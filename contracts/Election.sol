// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.19;

contract Election {
    address public admin;
    uint public candidatesCount;
    uint public votingStart;
    uint public votingEnd;

    struct Candidate {
        uint id;
        string name;
        string party;
        string imageUrl;
        uint voteCount;
        bool exists;
    }

    mapping(uint => Candidate) public candidates;
    mapping(address => bool) public voters;
    mapping(address => bytes32) public credentialHashByVoter;

    event CandidateAdded(uint id, string name, string party, string imageUrl);
    event CandidateDeleted(uint id);
    event VotedEvent(address voter, uint candidateId);
    event ElectionPeriodSet(uint start, uint end);
    event VoterCredentialRegistered(address voter, bytes32 credentialHash);

    modifier onlyAdmin() {
        require(msg.sender == admin, "Only admin can call this function");
        _;
    }

    modifier duringVoting() {
        require(block.timestamp >= votingStart && block.timestamp <= votingEnd, "Voting is not active");
        _;
    }

    constructor() {
        admin = msg.sender;
    }

    function addCandidate(string memory name, string memory party, string memory imageUrl) public onlyAdmin {
        candidatesCount++;
        candidates[candidatesCount] = Candidate(candidatesCount, name, party, imageUrl, 0, true);
        emit CandidateAdded(candidatesCount, name, party, imageUrl);
    }

    function deleteCandidate(uint id) public onlyAdmin {
        require(candidates[id].exists, "Candidate does not exist");
        delete candidates[id];
        emit CandidateDeleted(id);
    }

    function setVotingPeriod(uint start, uint end) public onlyAdmin {
        require(start < end, "Start must be before end");
        votingStart = start;
        votingEnd = end;
        emit ElectionPeriodSet(start, end);
    }

    function registerVoterCredential(bytes32 credentialHash) public {
        require(credentialHash != bytes32(0), "Credential hash cannot be zero");
        credentialHashByVoter[msg.sender] = credentialHash;
        emit VoterCredentialRegistered(msg.sender, credentialHash);
    }

    function isRegisteredVoter(address voter) public view returns (bool) {
        return credentialHashByVoter[voter] != bytes32(0);
    }

    function vote(uint candidateId) public duringVoting {
        require(isRegisteredVoter(msg.sender), "Voter is not registered");
        require(!voters[msg.sender], "You have already voted");
        require(candidates[candidateId].exists, "Candidate does not exist");
        voters[msg.sender] = true;
        candidates[candidateId].voteCount++;
        emit VotedEvent(msg.sender, candidateId);
    }
}
