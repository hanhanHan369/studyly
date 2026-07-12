// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {ERC1155} from "@openzeppelin/contracts/token/ERC1155/ERC1155.sol";

/// @title StudyLog - immutable Base Sepolia proof-of-study records
/// @notice Stores no notes, names, or private course content: only hashes and aggregate counts.
contract StudyLog is ERC1155 {
    uint256 public constant STREAK_7 = 7;
    uint256 public constant STREAK_30 = 30;
    uint256 public constant STREAK_100 = 100;
    struct Session { bytes32 contentHash; uint32 durationMinutes; uint16 tasksCompleted; uint16 tasksTotal; uint64 timestamp; }
    mapping(address => Session[]) private sessions;

    event SessionLogged(address indexed student, bytes32 indexed contentHash, uint32 durationMinutes, uint16 tasksCompleted, uint16 tasksTotal, uint64 timestamp);
    event MilestoneEarned(address indexed student, uint256 indexed badgeId);

    constructor() ERC1155("") {}

    function logSession(bytes32 contentHash, uint32 durationMinutes, uint16 tasksCompleted, uint16 tasksTotal, uint16 streak) external {
        require(contentHash != bytes32(0), "Hash required");
        require(durationMinutes > 0, "Duration required");
        sessions[msg.sender].push(Session(contentHash, durationMinutes, tasksCompleted, tasksTotal, uint64(block.timestamp)));
        emit SessionLogged(msg.sender, contentHash, durationMinutes, tasksCompleted, tasksTotal, uint64(block.timestamp));
        _awardMilestone(streak, STREAK_7); _awardMilestone(streak, STREAK_30); _awardMilestone(streak, STREAK_100);
    }

    function sessionCount(address student) external view returns (uint256) { return sessions[student].length; }
    function getSession(address student, uint256 index) external view returns (Session memory) { return sessions[student][index]; }

    function _awardMilestone(uint16 streak, uint256 milestone) private {
        if (streak >= milestone && balanceOf(msg.sender, milestone) == 0) { _mint(msg.sender, milestone, 1, ""); emit MilestoneEarned(msg.sender, milestone); }
    }
}
