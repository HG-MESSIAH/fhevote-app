// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "fhevm/lib/TFHE.sol";
import "fhevm/gateway/GatewayCaller.sol";

/**
 * @title FHEVote
 * @dev Decentralized confidential voting using Zama's FHEVM
 * Individual votes are encrypted, totals computed homomorphically
 */
contract FHEVote is GatewayCaller {
    
    // Election structure
    struct Election {
        uint256 id;
        string title;
        string[] options;
        address organizer;
        uint256 startTime;
        uint256 endTime;
        bool finalized;
        uint256 optionCount;
    }
    
    // Storage
    uint256 public electionCounter;
    mapping(uint256 => Election) public elections;
    mapping(uint256 => mapping(address => bool)) public hasVoted;
    mapping(uint256 => mapping(uint256 => euint32)) public encryptedVoteCounts;
    mapping(uint256 => mapping(uint256 => uint32)) public decryptedVoteCounts;
    
    // Mapping for decryption callbacks
    mapping(uint256 => DecryptionRequest) private decryptionRequests;
    uint256 private decryptionRequestCounter;
    
    struct DecryptionRequest {
        uint256 electionId;
        uint256 optionIndex;
        bool exists;
    }
    
    // Events
    event ElectionCreated(
        uint256 indexed electionId,
        string title,
        address indexed organizer,
        uint256 startTime,
        uint256 endTime,
        uint256 optionCount
    );
    
    event VoteCast(
        uint256 indexed electionId,
        address indexed voter
    );
    
    event ElectionFinalized(
        uint256 indexed electionId
    );
    
    event ResultsDecrypted(
        uint256 indexed electionId,
        uint256 optionIndex,
        uint32 voteCount
    );
    
    /**
     * @dev Create a new election
     * @param _title Election title
     * @param _options Array of voting options
     * @param _duration Duration in seconds
     */
    function createElection(
        string memory _title,
        string[] memory _options,
        uint256 _duration
    ) external returns (uint256) {
        require(_options.length >= 2, "Need at least 2 options");
        require(_options.length <= 10, "Max 10 options");
        require(_duration > 0, "Duration must be positive");
        require(bytes(_title).length > 0, "Title cannot be empty");
        
        uint256 electionId = electionCounter;
        electionCounter++;
        
        Election storage election = elections[electionId];
        election.id = electionId;
        election.title = _title;
        election.options = _options;
        election.organizer = msg.sender;
        election.startTime = block.timestamp;
        election.endTime = block.timestamp + _duration;
        election.finalized = false;
        election.optionCount = _options.length;
        
        // Initialize encrypted vote counts to 0
        for (uint256 i = 0; i < _options.length; i++) {
            encryptedVoteCounts[electionId][i] = TFHE.asEuint32(0);
        }
        
        emit ElectionCreated(
            electionId,
            _title,
            msg.sender,
            election.startTime,
            election.endTime,
            _options.length
        );
        
        return electionId;
    }
    
    /**
     * @dev Cast an encrypted vote
     * @param _electionId Election ID
     * @param _encryptedVoteIndex Encrypted vote option index (0-based)
     * @param inputProof Proof for encrypted input
     */
    function castVote(
        uint256 _electionId,
        einput _encryptedVoteIndex,
        bytes calldata inputProof
    ) external {
        Election storage election = elections[_electionId];
        
        require(election.startTime > 0, "Election does not exist");
        require(block.timestamp >= election.startTime, "Election not started");
        require(block.timestamp < election.endTime, "Election ended");
        require(!hasVoted[_electionId][msg.sender], "Already voted");
        require(!election.finalized, "Election finalized");
        
        // Convert encrypted input to euint32
        euint32 voteIndex = TFHE.asEuint32(_encryptedVoteIndex, inputProof);
        
        // For each option, increment if this is the chosen one
        // We use homomorphic comparison and addition
        for (uint256 i = 0; i < election.optionCount; i++) {
            // Check if voteIndex == i (encrypted comparison)
            ebool isMatch = TFHE.eq(voteIndex, TFHE.asEuint32(uint32(i)));
            
            // Convert boolean to uint32 (1 if match, 0 otherwise)
            euint32 increment = TFHE.select(isMatch, TFHE.asEuint32(1), TFHE.asEuint32(0));
            
            // Add to the count (homomorphic addition)
            encryptedVoteCounts[_electionId][i] = TFHE.add(
                encryptedVoteCounts[_electionId][i],
                increment
            );
        }
        
        hasVoted[_electionId][msg.sender] = true;
        
        emit VoteCast(_electionId, msg.sender);
    }
    
    /**
     * @dev Finalize election and decrypt results
     * @param _electionId Election ID
     */
    function finalizeElection(uint256 _electionId) external {
        Election storage election = elections[_electionId];
        
        require(election.startTime > 0, "Election does not exist");
        require(block.timestamp >= election.endTime, "Election still active");
        require(!election.finalized, "Already finalized");
        require(msg.sender == election.organizer, "Only organizer can finalize");
        
        election.finalized = true;
        
        // Request decryption for all vote counts
        for (uint256 i = 0; i < election.optionCount; i++) {
            uint256[] memory cts = new uint256[](1);
            cts[0] = Gateway.toUint256(encryptedVoteCounts[_electionId][i]);
            
            uint256 requestId = Gateway.requestDecryption(
                cts,
                this.callbackDecryption.selector,
                0,
                block.timestamp + 100,
                false
            );
            
            // Store the mapping between requestId and election/option
            decryptionRequests[requestId] = DecryptionRequest({
                electionId: _electionId,
                optionIndex: i,
                exists: true
            });
        }
        
        emit ElectionFinalized(_electionId);
    }
    
    /**
     * @dev Callback for decryption results
     * @param requestId The decryption request ID
     * @param decryptedValue The decrypted value
     */
    function callbackDecryption(
        uint256 requestId,
        uint256 decryptedValue
    ) public onlyGateway {
        DecryptionRequest memory request = decryptionRequests[requestId];
        require(request.exists, "Invalid decryption request");
        
        // Store the decrypted vote count
        decryptedVoteCounts[request.electionId][request.optionIndex] = uint32(decryptedValue);
        
        emit ResultsDecrypted(
            request.electionId,
            request.optionIndex,
            uint32(decryptedValue)
        );
        
        // Clean up the request
        delete decryptionRequests[requestId];
    }
    
    /**
     * @dev Get election details
     * @param _electionId Election ID
     */
    function getElection(uint256 _electionId) external view returns (
        string memory title,
        string[] memory options,
        address organizer,
        uint256 startTime,
        uint256 endTime,
        bool finalized
    ) {
        Election storage election = elections[_electionId];
        require(election.startTime > 0, "Election does not exist");
        
        return (
            election.title,
            election.options,
            election.organizer,
            election.startTime,
            election.endTime,
            election.finalized
        );
    }
    
    /**
     * @dev Get decrypted results (only after finalization)
     * @param _electionId Election ID
     */
    function getResults(uint256 _electionId) external view returns (uint32[] memory) {
        Election storage election = elections[_electionId];
        require(election.startTime > 0, "Election does not exist");
        require(election.finalized, "Election not finalized");
        
        uint32[] memory results = new uint32[](election.optionCount);
        for (uint256 i = 0; i < election.optionCount; i++) {
            results[i] = decryptedVoteCounts[_electionId][i];
        }
        
        return results;
    }
    
    /**
     * @dev Get all elections (for frontend display)
     */
    function getAllElections() external view returns (
        uint256[] memory ids,
        string[] memory titles,
        bool[] memory finalizedStatus
    ) {
        ids = new uint256[](electionCounter);
        titles = new string[](electionCounter);
        finalizedStatus = new bool[](electionCounter);
        
        for (uint256 i = 0; i < electionCounter; i++) {
            ids[i] = elections[i].id;
            titles[i] = elections[i].title;
            finalizedStatus[i] = elections[i].finalized;
        }
        
        return (ids, titles, finalizedStatus);
    }
    
    /**
     * @dev Check if an election exists
     * @param _electionId Election ID
     */
    function electionExists(uint256 _electionId) public view returns (bool) {
        return elections[_electionId].startTime > 0;
    }
    
    /**
     * @dev Check if election is active
     * @param _electionId Election ID
     */
    function isElectionActive(uint256 _electionId) public view returns (bool) {
        Election storage election = elections[_electionId];
        return election.startTime > 0 && 
               block.timestamp >= election.startTime && 
               block.timestamp < election.endTime && 
               !election.finalized;
    }
    
    /**
     * @dev Get time remaining for election
     * @param _electionId Election ID
     */
    function getTimeRemaining(uint256 _electionId) external view returns (uint256) {
        Election storage election = elections[_electionId];
        require(election.startTime > 0, "Election does not exist");
        
        if (block.timestamp >= election.endTime) {
            return 0;
        }
        
        return election.endTime - block.timestamp;
    }
    
    /**
     * @dev Get election info
     * @param _electionId Election ID
     */
    function getElectionInfo(uint256 _electionId) external view returns (
        string memory title,
        uint256 startTime,
        uint256 endTime,
        uint256 optionCount,
        bool finalized,
        bool isActive
    ) {
        Election storage election = elections[_electionId];
        require(election.startTime > 0, "Election does not exist");
        
        return (
            election.title,
            election.startTime,
            election.endTime,
            election.optionCount,
            election.finalized,
            isElectionActive(_electionId)
        );
    }
}
