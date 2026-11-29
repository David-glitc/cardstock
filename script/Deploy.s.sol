// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {Script} from "forge-std/Script.sol";
import {Cardstock, IChainlinkAggregator, IExactInputSingleRouter} from "../src/Cardstock.sol";
import {MockB20} from "../src/mocks/MockB20.sol";
import {MockUSDC} from "../src/mocks/MockUSDC.sol";
import {MockNavFeed} from "../src/mocks/MockNavFeed.sol";
import {MockRouter} from "../src/mocks/MockRouter.sol";
import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";

contract Deploy is Script {
    struct StockSpec {
        string name;
        string symbol;
        uint256 price;
    }

    function run() external {
        uint256 key = vm.envUint("PRIVATE_KEY");
        address deployer = vm.addr(key);

        StockSpec[] memory specs = new StockSpec[](3);
        specs[0] = StockSpec("Tesla, Inc.", "TSLAc", 250e8);
        specs[1] = StockSpec("NVIDIA Corporation", "NVDAc", 180e8);
        specs[2] = StockSpec("Amazon.com, Inc.", "AMZNc", 230e8);

        vm.startBroadcast(key);
        MockUSDC usdc = new MockUSDC("USD Coin", "USDC", 6);
        Cardstock card = new Cardstock(IERC20(address(usdc)), deployer);
        MockRouter router = new MockRouter();

        address[] memory stocks = new address[](specs.length);
        for (uint256 i = 0; i < specs.length; i++) {
            MockB20 stock = new MockB20(specs[i].name, specs[i].symbol, 8);
            MockNavFeed feed = new MockNavFeed(int256(specs[i].price));
            stocks[i] = address(stock);

            card.setFeed(address(stock), IChainlinkAggregator(address(feed)));
            router.setPair(address(usdc), address(stock), 1e6);

            // inventory: 10,000 shares per stock; router liquidity: 10,000 shares
            stock.mint(address(card), 10_000e8);
            stock.mint(address(router), 10_000e8);
        }
        card.setRouter(IExactInputSingleRouter(address(router)));
        // fee balance
        usdc.mint(address(card), 10_000e6);

        // demo deployer balances
        usdc.mint(deployer, 5_000e6);
        for (uint256 i = 0; i < specs.length; i++) {
            MockB20(address(stocks[i])).mint(deployer, 1_000e8);
        }

        vm.stopBroadcast();

        string memory json = _json(deployer, address(usdc), address(card), stocks, specs);
        vm.writeFile("deployments/base-sepolia.json", json);
    }

    function _json(address deployer, address usdc, address card, address[] memory stocks, StockSpec[] memory specs) internal pure returns (string memory) {
        string memory s = "{\n  \"chainId\": 84532,\n  \"deployer\": \"";
        s = string.concat(s, vm.toString(deployer));
        s = string.concat(s, "\",\n  \"usdc\": \"", vm.toString(usdc), "\",\n  \"cardstock\": \"", vm.toString(card), "\",\n  \"stocks\": [");
        for (uint256 i = 0; i < stocks.length; i++) {
            s = string.concat(s, "\n    {\"symbol\": \"", specs[i].symbol, "\", \"address\": \"", vm.toString(stocks[i]), "\", \"price\": \"", vm.toString(specs[i].price), "\"}");
            if (i < stocks.length - 1) s = string.concat(s, ",");
        }
        s = string.concat(s, "\n  ]\n}\n");
        return s;
    }
}