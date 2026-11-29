// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {ERC20} from "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {SafeERC20} from "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import {IERC20Metadata} from "@openzeppelin/contracts/token/ERC20/extensions/IERC20Metadata.sol";
import {ERC721} from "@openzeppelin/contracts/token/ERC721/ERC721.sol";
import {Ownable} from "@openzeppelin/contracts/access/Ownable.sol";
import {ReentrancyGuard} from "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import {Strings} from "@openzeppelin/contracts/utils/Strings.sol";
import {Base64} from "@openzeppelin/contracts/utils/Base64.sol";
import {Math} from "@openzeppelin/contracts/utils/math/Math.sol";

interface IChainlinkAggregator {
    function decimals() external view returns (uint8);

    function latestRoundData()
        external
        view
        returns (uint80 roundId, int256 answer, uint256 startedAt, uint256 updatedAt, uint80 answeredInRound);
}

interface IExactInputSingleRouter {
    struct ExactInputSingleParams {
        address tokenIn;
        address tokenOut;
        uint24 fee;
        address recipient;
        uint256 deadline;
        uint256 amountIn;
        uint256 amountOutMinimum;
        uint160 sqrtPriceLimitX96;
    }

    function exactInputSingle(ExactInputSingleParams calldata params) external payable returns (uint256 amountOut);
}

/**
 * @title Cardstock
 * @notice Giftable, fully backed tokenized-stock cards on Base.
 *
 * A card is an ERC-721 claim on `shares` of a B20 tokenized stock held by this
 * contract. Cards can be minted with the stock itself (1:1) or with USDC at the
 * Chainlink NAV plus a fee. The fee is swapped into more of the same stock and
 * paid out to cardholders pro-rata, so the treasury is always backed in the
 * stock it belongs to.
 *
 * The card art is generated onchain: `tokenURI` returns a base64 data URI, so a
 * card renders without any Cardstock server.
 */
contract Cardstock is ERC721, Ownable, ReentrancyGuard {
    using SafeERC20 for IERC20;
    using Strings for uint256;

    struct Card {
        address stock;
        uint128 shares; // B20 raw units (8 decimals for Coinbase tokenized stocks)
        uint64 serial;
        uint64 mintedAt;
        string message;
    }

    struct Gift {
        bytes32 codeHash;
        uint64 expiry;
        address from;
    }

    uint256 public constant SHARE_SCALE = 1e8; // B20 tokenized stocks use 8 decimals
    uint256 public constant FEE_SCALE = 10_000;
    uint16 public constant MAX_FEE_BPS = 500; // 5%
    uint256 public constant GENESIS_SUPPLY = 500;
    uint256 public constant GIFT_TTL = 30 days;
    uint256 public constant MAX_MESSAGE = 140;

    IERC20 public immutable usdc;
    IExactInputSingleRouter public router;

    uint16 public feeBps = 100; // 1% of notional, paid in the stock to cardholders
    uint256 public maxStaleness = 26 hours;
    address public operator;

    uint256 public nextSerial = 1;
    uint256 public totalMinted;

    mapping(uint256 => Card) private _cards;
    mapping(uint256 => Gift) private _gifts;

    mapping(address => uint256) public totalShares;
    mapping(address => uint256) public dividendPerShare; // 1e18
    mapping(address => uint256) public claimedDividends;
    mapping(uint256 => uint256) public dividendPaid;

    mapping(address => IChainlinkAggregator) public feeds;

    event CardMinted(uint256 indexed id, address indexed owner, address indexed stock, uint128 shares, uint64 serial, uint16 series);
    event CardGifted(uint256 indexed id, address indexed from, bytes32 codeHash, uint64 expiry);
    event CardClaimed(uint256 indexed id, address indexed to);
    event CardReclaimed(uint256 indexed id, address indexed to);
    event CardRedeemed(uint256 indexed id, address indexed to, uint128 shares, uint256 dividend);
    event DividendDistributed(address indexed stock, uint256 usdcIn, uint256 stockOut, uint256 perShare);
    event DividendClaimed(uint256 indexed id, address indexed to, uint256 amount);
    event InventoryDeposited(address indexed stock, uint256 amount);
    event InventoryRescued(address indexed stock, uint256 amount);
    event FeeUpdated(uint16 feeBps);
    event FeedSet(address indexed stock, address feed);
    event OperatorSet(address operator);
    event RouterSet(address router);
    event StalenessSet(uint256 seconds_);

    error CardNotFound(uint256 id);
    error NotCardOwner(uint256 id);
    error CardEscrowed(uint256 id);
    error CardNotEscrowed(uint256 id);
    error GiftExpired(uint256 id);
    error BadGiftCode(uint256 id);
    error EmptyMessage();
    error MessageTooLong();
    error NoShares();
    error UnknownStock(address stock);
    error NoFeed(address stock);
    error StalePrice(address stock, uint256 updatedAt);
    error InsufficientInventory(address stock, uint256 needed, uint256 available);
    error InsufficientAllowance();
    error NoSupply(address stock);
    error TooMuch();
    error BadRouter();
    error NoOperator();
    error ZeroAddress();
    error BadFee();

    constructor(IERC20 usdc_, address owner_) ERC721("Cardstock Card", "CARD") Ownable(owner_) {
        if (address(usdc_) == address(0) || owner_ == address(0)) revert ZeroAddress();
        usdc = usdc_;
        operator = owner_;
    }

    // ------------------------------------------------------------------ views

    function card(uint256 id) external view returns (Card memory) {
        if (_cards[id].stock == address(0)) revert CardNotFound(id);
        return _cards[id];
    }

    function giftOf(uint256 id) external view returns (Gift memory) {
        return _gifts[id];
    }

    function seriesOf(uint256 id) public view returns (uint16) {
        return _cards[id].serial <= GENESIS_SUPPLY ? 0 : 1;
    }

    function seriesName(uint256 id) external view returns (string memory) {
        return seriesOf(id) == 0 ? string("Genesis") : string("Series 1");
    }

    function nav(address stock) public view returns (uint256) {
        IChainlinkAggregator feed = feeds[stock];
        if (address(feed) == address(0)) revert NoFeed(stock);
        (, int256 answer, , uint256 updatedAt, ) = feed.latestRoundData();
        if (answer <= 0) revert StalePrice(stock, updatedAt);
        if (block.timestamp - updatedAt > maxStaleness) revert StalePrice(stock, updatedAt);
        return uint256(answer);
    }

    /// @notice Quote a USDC mint: notional (8 dec USD), fee (8 dec USD), USDC in (6 dec).
    function quoteMint(address stock, uint128 shares) public view returns (uint256 notional, uint256 fee, uint256 usdcIn) {
        notional = (uint256(shares) * nav(stock)) / SHARE_SCALE;
        fee = (notional * feeBps) / FEE_SCALE;
        usdcIn = (notional + fee + 99) / 100; // 8 dec USD -> 6 dec USDC, round up
    }

    function pendingDividend(uint256 id) public view returns (uint256) {
        Card memory c = _cards[id];
        if (c.stock == address(0)) return 0;
        uint256 accrued = Math.mulDiv(uint256(c.shares), dividendPerShare[c.stock], 1e18);
        uint256 paid = dividendPaid[id];
        return accrued > paid ? accrued - paid : 0;
    }

    /// @notice Unclaimed stock held for cardholders of `stock`.
    function unclaimed(address stock) public view returns (uint256) {
        uint256 accrued = Math.mulDiv(dividendPerShare[stock], totalShares[stock], 1e18);
        return accrued > claimedDividends[stock] ? accrued - claimedDividends[stock] : 0;
    }

    /// @notice Returns (balance, backing, unclaimed, shortfall). shortfall > 0 is an invariant break.
    function solvency(address stock) external view returns (uint256 balance, uint256 backing, uint256 unclaimed_, uint256 shortfall) {
        balance = IERC20(stock).balanceOf(address(this));
        backing = totalShares[stock];
        unclaimed_ = unclaimed(stock);
        uint256 required = backing + unclaimed_;
        shortfall = balance < required ? required - balance : 0;
    }

    function cardCount() external view returns (uint256) {
        return totalMinted;
    }

    // --------------------------------------------------------------- minting

    /// @notice Mint a card by depositing the exact B20 amount. No fee.
    function mintWithStock(address stock, uint128 shares, string calldata message) external nonReentrant returns (uint256 id) {
        if (shares == 0) revert NoShares();
        if (bytes(message).length > MAX_MESSAGE) revert MessageTooLong();
        id = _mintCard(stock, shares, message, msg.sender);
        IERC20(stock).safeTransferFrom(msg.sender, address(this), shares);
    }

    /// @notice Mint a card with USDC at NAV + fee. Requires inventory; the fee stays in the contract.
    function mintWithUsdc(address stock, uint128 shares, string calldata message) external nonReentrant returns (uint256 id) {
        if (shares == 0) revert NoShares();
        if (bytes(message).length > MAX_MESSAGE) revert MessageTooLong();
        (, , uint256 usdcIn) = quoteMint(stock, shares);
        if (IERC20(stock).balanceOf(address(this)) < totalShares[stock] + shares) {
            revert InsufficientInventory(stock, totalShares[stock] + shares, IERC20(stock).balanceOf(address(this)));
        }
        id = _mintCard(stock, shares, message, msg.sender);
        usdc.safeTransferFrom(msg.sender, address(this), usdcIn);
    }

    function _mintCard(address stock, uint128 shares, string memory message, address to) private returns (uint256 id) {
        if (feeds[stock] == IChainlinkAggregator(address(0))) revert NoFeed(stock);
        id = nextSerial++;
        uint64 serial = uint64(id);
        _cards[id] = Card({stock: stock, shares: shares, serial: serial, mintedAt: uint64(block.timestamp), message: message});
        dividendPaid[id] = dividendPerShare[stock];
        totalShares[stock] += shares;
        totalMinted++;
        _mint(to, id);
        emit CardMinted(id, to, stock, shares, serial, seriesOf(id));
    }

    // ---------------------------------------------------------------- gifting

    /// @notice Move a card into escrow, claimable by whoever knows `secret` (keccak256 of the secret).
    function gift(uint256 id, bytes32 codeHash) external nonReentrant {
        Card memory c = _cards[id];
        if (c.stock == address(0)) revert CardNotFound(id);
        if (msg.sender != ownerOf(id)) revert NotCardOwner(id);
        if (codeHash == 0) revert BadGiftCode(id);
        _gifts[id] = Gift({codeHash: codeHash, expiry: uint64(block.timestamp + GIFT_TTL), from: msg.sender});
        _transfer(msg.sender, address(this), id);
        emit CardGifted(id, msg.sender, codeHash, uint64(block.timestamp + GIFT_TTL));
    }

    /// @notice Claim an escrowed card with the secret. The card is transferred to the caller.
    function claimGift(uint256 id, string calldata secret) external nonReentrant {
        Gift memory g = _gifts[id];
        if (g.codeHash == 0) revert CardNotEscrowed(id);
        if (block.timestamp > g.expiry) revert GiftExpired(id);
        if (keccak256(bytes(secret)) != g.codeHash) revert BadGiftCode(id);
        delete _gifts[id];
        _transfer(address(this), msg.sender, id);
        emit CardClaimed(id, msg.sender);
    }

    /// @notice Return an expired escrowed card to its sender.
    function reclaimGift(uint256 id) external nonReentrant {
        Gift memory g = _gifts[id];
        if (g.codeHash == 0) revert CardNotEscrowed(id);
        if (block.timestamp <= g.expiry) revert GiftExpired(id);
        address to = g.from;
        delete _gifts[id];
        _transfer(address(this), to, id);
        emit CardReclaimed(id, to);
    }

    // --------------------------------------------------------------- redemption

    /// @notice Burn a card and receive its B20 plus any pending stock dividend.
    function redeem(uint256 id) external nonReentrant returns (uint256 stockAmount, uint256 dividend) {
        Card memory c = _cards[id];
        if (c.stock == address(0)) revert CardNotFound(id);
        if (msg.sender != ownerOf(id)) revert NotCardOwner(id);
        uint256 pending = pendingDividend(id);
        stockAmount = c.shares;
        dividend = pending;
        totalShares[c.stock] -= c.shares;
        claimedDividends[c.stock] += pending;
        delete _cards[id];
        delete _gifts[id];
        _burn(id);
        IERC20(c.stock).safeTransfer(msg.sender, stockAmount + pending);
        emit CardRedeemed(id, msg.sender, c.shares, pending);
    }

    /// @notice Claim the stock dividend accrued to a card without redeeming it.
    function claimDividend(uint256 id) external nonReentrant returns (uint256 amount) {
        Card memory c = _cards[id];
        if (c.stock == address(0)) revert CardNotFound(id);
        if (msg.sender != ownerOf(id)) revert NotCardOwner(id);
        amount = pendingDividend(id);
        if (amount == 0) return 0;
        dividendPaid[id] += amount;
        claimedDividends[c.stock] += amount;
        IERC20(c.stock).safeTransfer(msg.sender, amount);
        emit DividendClaimed(id, msg.sender, amount);
    }

    // ---------------------------------------------------------------- treasury

    /// @notice Deposit B20 inventory (anyone may donate; owner is expected).
    function depositInventory(address stock, uint256 amount) external nonReentrant {
        if (amount == 0) revert NoShares();
        IERC20(stock).safeTransferFrom(msg.sender, address(this), amount);
        emit InventoryDeposited(stock, amount);
    }

    /// @notice Swap USDC fees into `stock` and distribute them to cardholders pro-rata.
    function distribute(address stock, uint24 poolFee, uint256 amountIn, uint256 minOut) external nonReentrant returns (uint256 out) {
        if (msg.sender != operator) revert NoOperator();
        if (totalShares[stock] == 0) revert NoSupply(stock);
        out = _swap(stock, poolFee, amountIn, minOut);
        uint256 perShare = (out * 1e18) / totalShares[stock];
        dividendPerShare[stock] += perShare;
        emit DividendDistributed(stock, amountIn, out, perShare);
    }

    /// @notice Swap USDC fees into `stock` to refill inventory (no dividend accounting).
    function rebalance(address stock, uint24 poolFee, uint256 amountIn, uint256 minOut) external nonReentrant returns (uint256 out) {
        if (msg.sender != operator) revert NoOperator();
        out = _swap(stock, poolFee, amountIn, minOut);
    }

    function _swap(address stock, uint24 poolFee, uint256 amountIn, uint256 minOut) private returns (uint256 out) {
        if (address(router) == address(0)) revert BadRouter();
        if (amountIn == 0 || amountIn > usdc.balanceOf(address(this))) revert TooMuch();
        usdc.forceApprove(address(router), amountIn);
        out = IExactInputSingleRouter(router).exactInputSingle(
            IExactInputSingleRouter.ExactInputSingleParams({
                tokenIn: address(usdc),
                tokenOut: stock,
                fee: poolFee,
                recipient: address(this),
                deadline: block.timestamp,
                amountIn: amountIn,
                amountOutMinimum: minOut,
                sqrtPriceLimitX96: 0
            })
        );
        usdc.forceApprove(address(router), 0);
        if (out < minOut) revert TooMuch();
    }

    /// @notice Owner can withdraw only the unbacked excess (never card backing or dividends).
    function rescueExcess(address stock) external onlyOwner nonReentrant {
        uint256 balance = IERC20(stock).balanceOf(address(this));
        uint256 required = totalShares[stock] + unclaimed(stock);
        if (balance <= required) revert TooMuch();
        uint256 amount = balance - required;
        IERC20(stock).safeTransfer(owner(), amount);
        emit InventoryRescued(stock, amount);
    }

    // ----------------------------------------------------------------- config

    function setFeed(address stock, IChainlinkAggregator feed) external onlyOwner {
        feeds[stock] = feed;
        emit FeedSet(stock, address(feed));
    }

    function setRouter(IExactInputSingleRouter router_) external onlyOwner {
        if (address(router_) == address(0)) revert ZeroAddress();
        router = router_;
        emit RouterSet(address(router_));
    }

    function setOperator(address operator_) external onlyOwner {
        if (operator_ == address(0)) revert ZeroAddress();
        operator = operator_;
        emit OperatorSet(operator_);
    }

    function setFee(uint16 feeBps_) external onlyOwner {
        if (feeBps_ > MAX_FEE_BPS) revert BadFee();
        feeBps = feeBps_;
        emit FeeUpdated(feeBps_);
    }

    function setMaxStaleness(uint256 seconds_) external onlyOwner {
        maxStaleness = seconds_;
        emit StalenessSet(seconds_);
    }

    // -------------------------------------------------------------- token URI

    function tokenURI(uint256 id) public view override returns (string memory) {
        Card memory c = _cards[id];
        if (c.stock == address(0)) revert CardNotFound(id);
        string memory ticker = IERC20Metadata(c.stock).symbol();
        string memory svg = _cardSvg(id, c, ticker);
        string memory image = string.concat("data:image/svg+xml;base64,", Base64.encode(bytes(svg)));
        string memory attributes = string.concat(
            "[",
            _attr("Stock", ticker),
            ",",
            _attr("Shares", _fmt(c.shares)),
            ",",
            _attr("Series", seriesOf(id) == 0 ? string("Genesis") : string("Series 1")),
            ",",
            _attr("Serial", id.toString()),
            "]"
        );
        string memory json = string.concat(
            "{",
            '"name":',
            _jsonString(string.concat("Cardstock ", seriesOf(id) == 0 ? string("Genesis") : string("Series 1"), " #", id.toString())),
            ',"description":',
            _jsonString("A fully backed, giftable tokenized-stock card on Base. Redeem for the underlying tokenized stock at any time."),
            ',"image":',
            _jsonString(image),
            ',"attributes":',
            attributes,
            "}"
        );
        return string.concat("data:application/json;base64,", Base64.encode(bytes(json)));
    }

    function _attr(string memory key, string memory value) private pure returns (string memory) {
        return string.concat('{"trait_type":', _jsonString(key), ',"value":', _jsonString(value), "}");
    }

    function _jsonString(string memory s) private pure returns (string memory) {
        return string.concat('"', _escape(s), '"');
    }

    function _cardSvg(uint256 id, Card memory c, string memory ticker) private view returns (string memory) {
        uint256 hue = uint256(keccak256(abi.encodePacked(ticker))) % 360;
        string memory accent = _hsl(hue, 90, 62);
        string memory accent2 = _hsl((hue + 40) % 360, 85, 55);
        string memory amount = _fmt(c.shares);
        string memory message = _truncate(c.message, 46);
        string memory series = seriesOf(id) == 0 ? string("GENESIS") : string("SERIES 1");
        return string.concat(
            '<svg xmlns="http://www.w3.org/2000/svg" width="720" height="960" viewBox="0 0 720 960">',
            '<defs><linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">',
            '<stop offset="0" stop-color="#0B0D12"/><stop offset="1" stop-color="#151926"/></linearGradient>',
            '<linearGradient id="ac" x1="0" y1="0" x2="1" y2="1">',
            '<stop offset="0" stop-color="', accent, '"/><stop offset="1" stop-color="', accent2, '"/></linearGradient>',
            '</defs>',
            '<rect width="720" height="960" rx="48" fill="url(#bg)"/>',
            '<rect x="24" y="24" width="672" height="912" rx="36" fill="none" stroke="url(#ac)" stroke-opacity="0.55" stroke-width="2"/>',
            '<text x="64" y="112" font-family="Inter,Arial,sans-serif" font-size="26" font-weight="700" letter-spacing="6" fill="#E8EAF2">CARDSTOCK</text>',
            '<text x="656" y="112" text-anchor="end" font-family="Inter,Arial,sans-serif" font-size="22" font-weight="600" letter-spacing="3" fill="', accent, '">', series, ' #', id.toString(), '</text>',
            '<circle cx="360" cy="360" r="150" fill="url(#ac)" opacity="0.14"/>',
            '<circle cx="360" cy="360" r="110" fill="none" stroke="url(#ac)" stroke-width="3" opacity="0.8"/>',
            '<text x="360" y="345" text-anchor="middle" font-family="Inter,Arial,sans-serif" font-size="64" font-weight="800" fill="#FFFFFF">', ticker, '</text>',
            '<text x="360" y="405" text-anchor="middle" font-family="Inter,Arial,sans-serif" font-size="30" font-weight="600" fill="', accent, '">', amount, ' shares</text>',
            '<text x="64" y="600" font-family="Inter,Arial,sans-serif" font-size="20" font-weight="600" letter-spacing="4" fill="#7C8397">GIFT MESSAGE</text>',
            '<text x="64" y="650" font-family="Inter,Arial,sans-serif" font-size="30" fill="#E8EAF2">', message, '</text>',
            '<line x1="64" y1="720" x2="656" y2="720" stroke="#2A3040" stroke-width="1"/>',
            '<text x="64" y="780" font-family="Inter,Arial,sans-serif" font-size="24" fill="#B9BFD0">1:1 backed by ', ticker, ' on Base</text>',
            '<text x="64" y="822" font-family="Inter,Arial,sans-serif" font-size="24" fill="#7C8397">Redeem for the token. Gift it in one tap.</text>',
            '<text x="64" y="900" font-family="Inter,Arial,sans-serif" font-size="20" fill="#5E6579">cardstock | non-US | no voting rights</text>',
            '</svg>'
        );
    }

    function _hsl(uint256 h, uint256 s, uint256 l) private pure returns (string memory) {
        // returns hsl() string; SVG supports CSS color syntax
        return string.concat("hsl(", h.toString(), ",", s.toString(), "%,", l.toString(), "%)");
    }

    function _truncate(string memory s, uint256 max) private pure returns (string memory) {
        bytes memory b = bytes(s);
        if (b.length <= max) return s;
        string memory out;
        for (uint256 i = 0; i < max - 1; i++) {
            out = string.concat(out, string(abi.encodePacked(b[i])));
        }
        return string.concat(out, "...");
    }

    function _escape(string memory s) private pure returns (string memory) {
        bytes memory b = bytes(s);
        string memory out;
        for (uint256 i = 0; i < b.length; i++) {
            bytes1 c = b[i];
            if (c == 0x26) out = string.concat(out, "&amp;");
            else if (c == 0x3C) out = string.concat(out, "&lt;");
            else if (c == 0x3E) out = string.concat(out, "&gt;");
            else if (c == 0x22) out = string.concat(out, "&quot;");
            else out = string.concat(out, string(abi.encodePacked(c)));
        }
        return out;
    }

    function _fmt(uint128 shares) private pure returns (string memory) {
        uint256 whole = uint256(shares) / SHARE_SCALE;
        uint256 frac = uint256(shares) % SHARE_SCALE;
        bytes memory f = bytes(frac.toString());
        while (f.length < 8) f = bytes.concat("0", f);
        uint256 len = f.length;
        while (len > 2 && f[len - 1] == 0x30) len--;
        bytes memory trimmed = new bytes(len);
        for (uint256 i = 0; i < len; i++) trimmed[i] = f[i];
        return string.concat(whole.toString(), ".", string(trimmed));
    }

    // --------------------------------------------------------------- overrides

    function _update(address to, uint256 tokenId, address auth) internal override returns (address) {
        if (to != address(0)) {
            bytes32 code = _gifts[tokenId].codeHash;
            if (to == address(this)) {
                if (code == 0) revert CardNotEscrowed(tokenId);
            } else if (auth == address(this)) {
                if (code == 0) revert CardNotEscrowed(tokenId);
            } else if (code != 0) {
                revert CardEscrowed(tokenId);
            }
        }
        return super._update(to, tokenId, auth);
    }
}