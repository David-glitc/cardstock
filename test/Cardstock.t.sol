// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {Test} from "forge-std/Test.sol";
import {Cardstock, IChainlinkAggregator, IExactInputSingleRouter} from "../src/Cardstock.sol";
import {MockB20} from "../src/mocks/MockB20.sol";
import {MockUSDC} from "../src/mocks/MockUSDC.sol";
import {MockNavFeed} from "../src/mocks/MockNavFeed.sol";
import {MockRouter} from "../src/mocks/MockRouter.sol";
import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";

contract CardstockTest is Test {
    Cardstock internal card;
    MockUSDC internal usdc;
    MockB20 internal stock;
    MockNavFeed internal feed;
    MockRouter internal router;

    address internal owner = address(this);
    address internal alice = makeAddr("alice");
    address internal bob = makeAddr("bob");

    uint256 internal constant PRICE = 250e8; // $250 per share, 8 decimals
    uint128 internal constant SHARES = 10e8; // 10 shares

    function setUp() public {
        usdc = new MockUSDC("USD Coin", "USDC", 6);
        stock = new MockB20("Tesla, Inc.", "TSLAc", 8);
        feed = new MockNavFeed(int256(PRICE));
        router = new MockRouter();
        router.setPair(address(usdc), address(stock), 1e6);
        card = new Cardstock(IERC20(address(usdc)), owner);
        card.setFeed(address(stock), IChainlinkAggregator(address(feed)));
        card.setRouter(IExactInputSingleRouter(address(router)));

        // inventory + fees
        stock.mint(address(card), 1000e8);
        usdc.mint(address(card), 1000e6);
        stock.mint(address(router), 1000e8);

        // users
        stock.mint(alice, 100e8);
        usdc.mint(alice, 1000e6);
        stock.mint(bob, 100e8);
        usdc.mint(bob, 1000e6);

        vm.prank(alice);
        stock.approve(address(card), type(uint256).max);
        vm.prank(bob);
        stock.approve(address(card), type(uint256).max);
        vm.prank(alice);
        usdc.approve(address(card), type(uint256).max);
        vm.prank(bob);
        usdc.approve(address(card), type(uint256).max);
    }

    function _mintAlice(uint128 shares, string memory message) internal returns (uint256 id) {
        vm.prank(alice);
        id = card.mintWithStock(address(stock), shares, message);
    }

    function test_mintWithStock_backedAndRendered() public {
        uint256 id = _mintAlice(SHARES, "gm");
        assertEq(card.ownerOf(id), alice);
        (address s, uint128 shares, uint64 serial, , string memory message) = _card(id);
        assertEq(s, address(stock));
        assertEq(shares, SHARES);
        assertEq(serial, 1);
        assertEq(message, "gm");
        assertEq(stock.balanceOf(address(card)), 1000e8 + SHARES);
        assertEq(card.seriesOf(id), 0);
        assertEq(card.seriesName(id), "Genesis");

        string memory uri = card.tokenURI(id);
        assertTrue(_contains(uri, "data:application/json;base64,"));
        assertTrue(bytes(uri).length > 2000);
    }

    function test_mintWithUsdc_pricedAtNavPlusFee() public {
        uint256 before = usdc.balanceOf(alice);
        vm.prank(alice);
        uint256 id = card.mintWithUsdc(address(stock), 1e8, "one share");
        // notional $250 + 1% fee = $252.50 -> 252.50 USDC
        assertEq(usdc.balanceOf(alice), before - 252.5e6);
        assertEq(card.totalShares(address(stock)), 1e8);
        assertEq(card.ownerOf(id), alice);
        (, uint256 fee, uint256 usdcIn) = card.quoteMint(address(stock), 1e8);
        assertEq(usdcIn, 252.5e6);
        assertEq(fee, 2.5e8);
    }

    function test_mintWithUsdc_insufficientInventoryReverts() public {
        usdc.mint(address(this), 1e12);
        usdc.approve(address(card), type(uint256).max);
        vm.prank(address(this));
        card.mintWithUsdc(address(stock), 1000e8, "all");
        vm.prank(bob);
        vm.expectRevert();
        card.mintWithUsdc(address(stock), 1e8, "more");
    }

    function test_giftClaimFlow() public {
        uint256 id = _mintAlice(SHARES, "for you");
        bytes32 code = keccak256(bytes("open sesame"));
        vm.prank(alice);
        card.gift(id, code);
        assertEq(card.ownerOf(id), address(card));
        assertEq(card.giftOf(id).from, alice);

        // owner cannot move an escrowed card
        vm.prank(alice);
        vm.expectRevert();
        card.transferFrom(address(card), alice, id);

        // wrong code
        vm.prank(bob);
        vm.expectRevert();
        card.claimGift(id, "nope");

        // right code
        vm.prank(bob);
        card.claimGift(id, "open sesame");
        assertEq(card.ownerOf(id), bob);
        assertEq(card.giftOf(id).codeHash, bytes32(0));
    }

    function test_giftExpiresAndReclaims() public {
        uint256 id = _mintAlice(SHARES, "expiring");
        vm.prank(alice);
        card.gift(id, keccak256(bytes("x")));
        vm.warp(block.timestamp + 31 days);
        vm.prank(bob);
        vm.expectRevert();
        card.claimGift(id, "x");
        card.reclaimGift(id);
        assertEq(card.ownerOf(id), alice);
    }

    function test_redeemReturnsStock() public {
        uint256 id = _mintAlice(5e8, "redeem me");
        uint256 before = stock.balanceOf(alice);
        vm.prank(alice);
        (uint256 stockAmount, uint256 dividend) = card.redeem(id);
        assertEq(stockAmount, 5e8);
        assertEq(dividend, 0);
        assertEq(stock.balanceOf(alice), before + 5e8);
        assertEq(card.totalShares(address(stock)), 0);
        vm.expectRevert();
        card.card(id);
    }

    function test_distributePaysCardholdersProRata() public {
        uint256 a = _mintAlice(5e8, "a");
        vm.prank(bob);
        uint256 b = card.mintWithStock(address(stock), 5e8, "b");

        // 100 USDC of fees -> 1 share of stock (mock rate)
        vm.prank(owner);
        card.distribute(address(stock), 500, 100e6, 0);
        assertEq(card.pendingDividend(a), 0.5e8);
        assertEq(card.pendingDividend(b), 0.5e8);

        uint256 before = stock.balanceOf(alice);
        vm.prank(alice);
        card.claimDividend(a);
        assertEq(stock.balanceOf(alice), before + 0.5e8);
        assertEq(card.pendingDividend(a), 0);

        (, , uint256 unclaimed, uint256 shortfall) = card.solvency(address(stock));
        assertEq(shortfall, 0);
        assertEq(unclaimed, 0.5e8);
    }

    function test_redeemPaysPendingDividend() public {
        uint256 id = _mintAlice(5e8, "dividend");
        vm.prank(owner);
        card.distribute(address(stock), 500, 100e6, 0);
        uint256 before = stock.balanceOf(alice);
        vm.prank(alice);
        (, uint256 dividend) = card.redeem(id);
        assertEq(dividend, 1e8);
        assertEq(stock.balanceOf(alice), before + 5e8 + 1e8);
    }

    function test_onlyOperatorCanDistribute() public {
        _mintAlice(SHARES, "x");
        vm.prank(alice);
        vm.expectRevert();
        card.distribute(address(stock), 500, 1e6, 0);
    }

    function test_stalePriceBlocksMint() public {
        vm.warp(block.timestamp + 27 hours);
        vm.prank(alice);
        vm.expectRevert();
        card.mintWithUsdc(address(stock), 1e8, "stale");
    }

    function test_feeBounds() public {
        vm.expectRevert();
        card.setFee(501);
        card.setFee(500);
        assertEq(card.feeBps(), 500);
    }

    function test_rescueOnlyExcess() public {
        usdc.mint(address(this), 1e12);
        usdc.approve(address(card), type(uint256).max);
        vm.prank(address(this));
        card.mintWithUsdc(address(stock), 1000e8, "backing");
        stock.mint(address(card), 5e8); // unbacked excess
        uint256 before = stock.balanceOf(owner);
        card.rescueExcess(address(stock));
        assertEq(stock.balanceOf(owner), before + 5e8);
        vm.expectRevert();
        card.rescueExcess(address(stock));
    }

    function test_solvencyHoldsAcrossFlow() public {
        _mintAlice(5e8, "a");
        vm.prank(bob);
        card.mintWithStock(address(stock), 5e8, "b");
        vm.prank(owner);
        card.distribute(address(stock), 500, 50e6, 0);
        (uint256 balance, uint256 backing, uint256 unclaimed, uint256 shortfall) = card.solvency(address(stock));
        assertEq(shortfall, 0);
        assertGe(balance, backing + unclaimed);
    }

    function _card(uint256 id) internal view returns (address, uint128, uint64, uint64, string memory) {
        Cardstock.Card memory c = card.card(id);
        return (c.stock, c.shares, c.serial, c.mintedAt, c.message);
    }

    function _contains(string memory haystack, string memory needle) internal pure returns (bool) {
        bytes memory h = bytes(haystack);
        bytes memory n = bytes(needle);
        if (n.length == 0) return true;
        for (uint256 i = 0; i + n.length <= h.length; i++) {
            bool ok = true;
            for (uint256 j = 0; j < n.length; j++) {
                if (h[i + j] != n[j]) {
                    ok = false;
                    break;
                }
            }
            if (ok) return true;
        }
        return false;
    }
}