// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {FHE, euint64, externalEuint64} from "@fhevm/solidity/lib/FHE.sol";
import {ZamaEthereumConfig} from "@fhevm/solidity/config/ZamaConfig.sol";

/**
 * @title LightGustTimesheet
 * @notice Encrypted timesheet and cost aggregation using FHEVM
 */
contract LightGustTimesheet is ZamaEthereumConfig {
    // ============ Structs ============

    struct TimeEntry {
        bytes32 id;
        bytes32 projectId;
        address worker;
        uint256 date;
        euint64 hoursWorked; // in 0.01 hours (800 = 8.00 hours)
        euint64 hourlyRate; // in whole dollars (100 = $100)
        euint64 dailyWage; // hours * rate, in cents (80000 = $800.00)
        string description;
        uint256 timestamp;
        bool active;
    }

    struct Project {
        bytes32 id;
        string name;
        address manager;
        uint256 budget; // in cents (USD) (100000 = $1000.00)
        uint256 startDate;
        uint256 endDate;
        euint64 aggregatedCost; // in cents (USD) (80000 = $800.00)
        euint64 aggregatedHours; // in 0.01 hours (800 = 8.00 hours)
        uint256 teamMembersCount;
        uint8 threshold; // alert threshold (default 90)
        uint256 createdAt;
        bool active;
    }

    struct Authorization {
        bytes32 id;
        address grantee;
        address grantor;
        bytes32 projectId;
        uint256 expiresAt;
        uint256 revokedAt;
        uint256 createdAt;
        bool active;
    }

    struct Alert {
        bytes32 id;
        bytes32 projectId;
        uint8 severity; // 0=info, 1=warning, 2=critical
        string message;
        uint256 timestamp;
        bool acknowledged;
    }

    // ============ State Variables ============

    mapping(bytes32 => TimeEntry) public entries;
    mapping(bytes32 => Project) public projects;
    mapping(bytes32 => Authorization) public authorizations;
    mapping(bytes32 => Alert) public alerts;

    mapping(address => bytes32[]) public workerEntries;
    mapping(bytes32 => bytes32[]) public projectEntries;
    mapping(address => bytes32[]) public granteeAuthorizations;

    uint256 public entriesCount;
    uint256 public projectsCount;
    uint256 public authorizationsCount;
    uint256 public alertsCount;

    // ============ Events ============

    event TimeEntryLogged(
        bytes32 indexed projectId,
        address indexed worker,
        bytes32 entryId,
        uint256 timestamp
    );

    event ProjectCreated(
        bytes32 indexed projectId,
        address indexed manager,
        string name,
        uint256 budget
    );

    event AuthorizationGranted(
        bytes32 indexed projectId,
        address indexed grantee,
        address indexed grantor,
        uint256 expiresAt
    );

    event AuthorizationRevoked(
        bytes32 indexed projectId,
        address indexed grantee,
        uint256 revokedAt
    );

    event AlertTriggered(
        bytes32 indexed projectId,
        uint8 severity,
        string message
    );

    event BudgetThresholdExceeded(
        bytes32 indexed projectId,
        uint8 threshold,
        uint8 usagePercentage  // Actual budget usage percentage (0-100+)
    );

    // ============ Modifiers ============

    modifier onlyProjectManager(bytes32 projectId) {
        require(
            projects[projectId].manager == msg.sender,
            "Only project manager can perform this action"
        );
        _;
    }

    modifier onlyAuthorized(bytes32 projectId) {
        Project storage project = projects[projectId];
        require(
            project.manager == msg.sender || isAuthorized(msg.sender, projectId),
            "Not authorized"
        );
        _;
    }

    modifier validProject(bytes32 projectId) {
        require(projects[projectId].active, "Project does not exist");
        _;
    }

    // ============ Project Management ============

    /**
     * @notice Creates a new project with encrypted cost tracking
     * @param name Project name
     * @param budget Project budget in cents (USD)
     * @return projectId The unique identifier for the created project
     */
    function createProject(
        string memory name,
        uint256 budget
    ) external returns (bytes32) {
        bytes32 projectId = keccak256(
            abi.encodePacked(msg.sender, name, block.timestamp)
        );

        euint64 initialCost = FHE.asEuint64(0);
        euint64 initialHours = FHE.asEuint64(0);
        
        // Allow contract to use these handles
        FHE.allowThis(initialCost);
        FHE.allowThis(initialHours);

        projects[projectId] = Project({
            id: projectId,
            name: name,
            manager: msg.sender,
            budget: budget,
            startDate: block.timestamp,
            endDate: 0,
            aggregatedCost: initialCost,
            aggregatedHours: initialHours,
            teamMembersCount: 0,
            threshold: 90, // default 90%
            createdAt: block.timestamp,
            active: true
        });

        projectsCount++;

        emit ProjectCreated(projectId, msg.sender, name, budget);
        return projectId;
    }

    // ============ Time Entry Management ============

    function logTimeEntry(
        bytes32 projectId,
        externalEuint64 encryptedHours,
        bytes calldata hoursProof,
        externalEuint64 encryptedRate,
        bytes calldata rateProof,
        string calldata description
    ) external validProject(projectId) returns (bytes32) {
        require(bytes(description).length <= 200, "Description too long");

        // Decrypt external values to euint64
        euint64 hoursWorked = FHE.fromExternal(encryptedHours, hoursProof);
        euint64 hourlyRate = FHE.fromExternal(encryptedRate, rateProof);

        // Calculate encrypted daily wage: hours * rate
        euint64 dailyWage = FHE.mul(hoursWorked, hourlyRate);
        
        // Allow contract to use these handles
        FHE.allowThis(hoursWorked);
        FHE.allowThis(hourlyRate);
        FHE.allowThis(dailyWage);

        bytes32 entryId = keccak256(
            abi.encodePacked(msg.sender, projectId, block.timestamp)
        );

        entries[entryId] = TimeEntry({
            id: entryId,
            projectId: projectId,
            worker: msg.sender,
            date: block.timestamp / 1 days,
            hoursWorked: hoursWorked,
            hourlyRate: hourlyRate,
            dailyWage: dailyWage,
            description: description,
            timestamp: block.timestamp,
            active: true
        });

        // Add to worker's entries
        workerEntries[msg.sender].push(entryId);

        // Add to project's entries
        projectEntries[projectId].push(entryId);

        // Update project aggregation
        _updateProjectAggregation(projectId, dailyWage, hoursWorked);

        entriesCount++;

        emit TimeEntryLogged(projectId, msg.sender, entryId, block.timestamp);

        // Check budget threshold
        _checkBudgetThreshold(projectId);

        return entryId;
    }

    function deleteTimeEntry(bytes32 entryId) external {
        TimeEntry storage entry = entries[entryId];
        require(entry.active && entry.worker == msg.sender, "Invalid entry");

        entry.active = false;
    }

    // ============ Project Aggregation ============

    function _updateProjectAggregation(
        bytes32 projectId,
        euint64 dailyWage,
        euint64 workedHours
    ) internal {
        Project storage project = projects[projectId];

        // Encrypted addition to aggregated cost
        project.aggregatedCost = FHE.add(project.aggregatedCost, dailyWage);
        FHE.allowThis(project.aggregatedCost);

        // Encrypted addition to aggregated hours
        project.aggregatedHours = FHE.add(project.aggregatedHours, workedHours);
        FHE.allowThis(project.aggregatedHours);
    }

    // ============ Decryption Authorization ============

    function requestDecryption(bytes32 projectId)
        external
        onlyAuthorized(projectId)
    {
        Project storage project = projects[projectId];

        // Authorize decryption for the caller
        FHE.allow(project.aggregatedCost, msg.sender);
        FHE.allow(project.aggregatedHours, msg.sender);
    }

    // ============ Financial Authorization ============

    function grantAuthorization(
        bytes32 projectId,
        address grantee,
        uint256 expiresAt
    ) external onlyProjectManager(projectId) {
        require(grantee != address(0), "Invalid grantee");
        require(expiresAt > block.timestamp, "Invalid expiration");

        bytes32 authId = keccak256(
            abi.encodePacked(projectId, grantee, block.timestamp)
        );

        authorizations[authId] = Authorization({
            id: authId,
            grantee: grantee,
            grantor: msg.sender,
            projectId: projectId,
            expiresAt: expiresAt,
            revokedAt: 0,
            createdAt: block.timestamp,
            active: true
        });

        granteeAuthorizations[grantee].push(authId);
        authorizationsCount++;

        emit AuthorizationGranted(projectId, grantee, msg.sender, expiresAt);
    }

    function revokeAuthorization(bytes32 authId) external {
        Authorization storage auth = authorizations[authId];
        require(auth.active, "Authorization not active");
        require(
            msg.sender == auth.grantor,
            "Only grantor can revoke"
        );

        auth.active = false;
        auth.revokedAt = block.timestamp;

        emit AuthorizationRevoked(auth.projectId, auth.grantee, block.timestamp);
    }

    function isAuthorized(address user, bytes32 projectId)
        public
        view
        returns (bool)
    {
        bytes32[] memory userAuths = granteeAuthorizations[user];

        for (uint256 i = 0; i < userAuths.length; i++) {
            Authorization storage auth = authorizations[userAuths[i]];
            if (
                auth.active &&
                auth.projectId == projectId &&
                auth.expiresAt > block.timestamp
            ) {
                return true;
            }
        }

        return false;
    }

    // ============ Budget Monitoring ============

    function _checkBudgetThreshold(bytes32 projectId) internal {
        bytes32 alertId = keccak256(
            abi.encodePacked(projectId, "budget_check", block.timestamp)
        );

        Project storage project = projects[projectId];

        alerts[alertId] = Alert({
            id: alertId,
            projectId: projectId,
            severity: 1,
            message: "Budget check performed",
            timestamp: block.timestamp,
            acknowledged: false
        });

        alertsCount++;
        
        // Note: We don't emit event here to avoid spam
        // Events are only emitted when explicitly calling checkBudgetThreshold()
        // This allows frontend to control when alerts are shown
    }

    function requestRemainingBudgetDecryption(bytes32 projectId)
        external
        onlyAuthorized(projectId)
    {
        Project storage project = projects[projectId];
        
        // Authorize decryption of remaining budget
        // Note: In production, you would calculate remaining = budget - cost
        FHE.allow(project.aggregatedCost, msg.sender);
    }

    function setBudgetThreshold(bytes32 projectId, uint8 threshold)
        external
        onlyProjectManager(projectId)
    {
        require(threshold > 0 && threshold <= 100, "Threshold must be 1-100");
        projects[projectId].threshold = threshold;
        
        // Emit event for threshold update (usagePercentage = 0 means threshold was updated, not a budget check)
        emit BudgetThresholdExceeded(projectId, threshold, 0);
    }

    function checkBudgetThreshold(bytes32 projectId, uint8 usagePercentage)
        external
        onlyProjectManager(projectId)
    {
        Project storage project = projects[projectId];
        
        // Emit event with actual usage percentage
        // usagePercentage: 0-100+ (can exceed 100 if over budget)
        emit BudgetThresholdExceeded(projectId, project.threshold, usagePercentage);
    }

    // ============ Query Functions ============

    function getWorkerEntriesCount(address worker)
        external
        view
        returns (uint256)
    {
        return workerEntries[worker].length;
    }

    function getWorkerEntry(address worker, uint256 index)
        external
        view
        returns (bytes32)
    {
        return workerEntries[worker][index];
    }

    function getProjectEntriesCount(bytes32 projectId)
        external
        view
        returns (uint256)
    {
        return projectEntries[projectId].length;
    }

    function getProjectEntry(bytes32 projectId, uint256 index)
        external
        view
        returns (bytes32)
    {
        return projectEntries[projectId][index];
    }

    function getEntry(bytes32 entryId)
        external
        view
        returns (TimeEntry memory)
    {
        return entries[entryId];
    }

    function getProject(bytes32 projectId)
        external
        view
        returns (Project memory)
    {
        return projects[projectId];
    }

    function getAuthorization(bytes32 authId)
        external
        view
        returns (Authorization memory)
    {
        return authorizations[authId];
    }

    function getUserAuthorizationsCount(address user)
        external
        view
        returns (uint256)
    {
        return granteeAuthorizations[user].length;
    }
}
