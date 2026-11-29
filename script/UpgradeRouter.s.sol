// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {Script} from "forge-std/Script.sol";
import {Cardstock, IExactInputSingleRouter} from "../src/Cardstock.sol";
import {MockRouter} from "../src/mocks/MockRouter.sol";
import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";

contract UpgradeRouter is Script {
    function run() external {
        uint256 key = vm.envUint("PRIVATE_KEY");
        address deployer = vm.addr(key);
        address usdc = 0x63Dd0eC3Ee96fE2d7CBc0D36F06953e5514a0cb2;
        address card = 0x2641CB431D04A2Da62C9674D930d04b0580b0723;
        address[] memory stocks = new address[](3);
        stocks[0] = 0xa4A74309C8f4c86bdb4e1752F91e31A92a4122aC;
        stocks[1] = 0xc99533d1F51aFb0007AeDC3959dCf86D69C0B80b;
        stocks[2] = 0xbeEaF6D3F67B9C2d88E1134195863a99390f973D;

        vm.startBroadcast(key);
        MockRouter router = new MockRouter();
        for (uint256 i = 0; i < stocks.length; i++) {
            router.setPair(usdc, stocks[i], 1e6);
            IERC20(stocks[i]).approve(address(router), 500e8);
            router.deposit(stocks[i], 500e8);
        }
        Cardstock(card).setRouter(IExactInputSingleRouter(address(router)));
        vm.stopBroadcast();

        vm.writeFile("deployments/router.json", string.concat("{\n  \"router\": \"", vm.toString(address(router)), "\"\n}\n"));
    }
}