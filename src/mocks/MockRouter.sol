// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {SafeERC20} from "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import {IExactInputSingleRouter} from "../Cardstock.sol";

/// @notice Fixed-rate multi-pair router for Base Sepolia. `rate` is token-out raw units per token-in unit.
contract MockRouter {
    using SafeERC20 for IERC20;

    address public owner;
    mapping(address => mapping(address => uint256)) public rate;

    event PairSet(address tokenIn, address tokenOut, uint256 rate);
    event Deposited(address token, uint256 amount);
    event Withdrawn(address token, uint256 amount);

    constructor() {
        owner = msg.sender;
    }

    function setPair(address tokenIn, address tokenOut, uint256 rate_) external {
        require(msg.sender == owner, "owner");
        rate[tokenIn][tokenOut] = rate_;
        emit PairSet(tokenIn, tokenOut, rate_);
    }

    function deposit(address token, uint256 amount) external {
        IERC20(token).safeTransferFrom(msg.sender, address(this), amount);
        emit Deposited(token, amount);
    }

    function withdraw(address token, uint256 amount) external {
        require(msg.sender == owner, "owner");
        IERC20(token).safeTransfer(owner, amount);
        emit Withdrawn(token, amount);
    }

    function exactInputSingle(IExactInputSingleRouter.ExactInputSingleParams calldata p)
        external
        returns (uint256 amountOut)
    {
        uint256 r = rate[p.tokenIn][p.tokenOut];
        require(r > 0, "pair");
        IERC20(p.tokenIn).safeTransferFrom(msg.sender, address(this), p.amountIn);
        amountOut = (p.amountIn * r) / 1e6;
        require(IERC20(p.tokenOut).balanceOf(address(this)) >= amountOut, "liquidity");
        IERC20(p.tokenOut).safeTransfer(p.recipient, amountOut);
    }
}