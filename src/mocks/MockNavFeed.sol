// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

contract MockNavFeed {
    int256 public answer;
    uint256 public updatedAt;
    uint8 public constant decimals = 8;

    constructor(int256 answer_) {
        answer = answer_;
        updatedAt = block.timestamp;
    }

    function setPrice(int256 answer_) external {
        answer = answer_;
        updatedAt = block.timestamp;
    }

    function latestRoundData()
        external
        view
        returns (uint80 roundId, int256 answer_, uint256 startedAt, uint256 updated, uint80 answeredInRound)
    {
        return (0, answer, 0, updatedAt, 0);
    }
}