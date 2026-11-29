// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {ERC20} from "@openzeppelin/contracts/token/ERC20/ERC20.sol";

/// @notice Minimal B20 stand-in for Base Sepolia: 8 decimals and a multiplier.
contract MockB20 is ERC20 {
    uint8 private immutable _decimals;
    uint256 public multiplier = 1e18;

    event MultiplierUpdated(uint256 multiplier);

    constructor(string memory name_, string memory symbol_, uint8 decimals_) ERC20(name_, symbol_) {
        _decimals = decimals_;
    }

    function decimals() public view override returns (uint8) {
        return _decimals;
    }

    function balanceOfUI(address account) external view returns (uint256) {
        return (balanceOf(account) * multiplier) / 1e18;
    }

    function mint(address to, uint256 amount) external {
        _mint(to, amount);
    }

    function setMultiplier(uint256 multiplier_) external {
        multiplier = multiplier_;
        emit MultiplierUpdated(multiplier_);
    }
}