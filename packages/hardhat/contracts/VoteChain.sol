// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

/// One deployment represents one public poll.
contract VoteChain {
    mapping(address => bool) private voted;
    uint256 private yes;
    uint256 private no;
    event VoteCast(address indexed voter, bool support);

    function vote(bool support) external {
        require(!voted[msg.sender], "Already voted");
        voted[msg.sender] = true;
        if (support) yes++;
        else no++;
        emit VoteCast(msg.sender, support);
    }

    function results() external view returns (uint256, uint256) {
        return (yes, no);
    }

    function hasVoted(address voter) external view returns (bool) {
        return voted[voter];
    }
}
