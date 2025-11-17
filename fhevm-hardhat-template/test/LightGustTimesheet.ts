import { expect } from "chai";
import { ethers } from "hardhat";
import { LightGustTimesheet } from "../typechain-types";

describe("LightGustTimesheet", function () {
  let lightGust: LightGustTimesheet;
  let owner: any;
  let projectManager: any;
  let worker: any;
  let cfo: any;

  // Test constants
  const PROJECT_NAME = "Frontend Development";
  const BUDGET = ethers.parseUnits("10000", 0); // 10000 USD in cents
  const THRESHOLD = 90; // Alert threshold percentage

  beforeEach(async function () {
    [owner, projectManager, worker, cfo] = await ethers.getSigners();

    const LightGustTimesheet = await ethers.getContractFactory(
      "LightGustTimesheet"
    );
    lightGust = await LightGustTimesheet.deploy();
    await lightGust.waitForDeployment();
  });

  describe("Project Management", function () {
    it("Should create a project", async function () {
      const startDate = Math.floor(Date.now() / 1000);
      const endDate = startDate + 30 * 24 * 60 * 60; // 30 days later

      const tx = await lightGust
        .connect(projectManager)
        .createProject(
          PROJECT_NAME,
          BUDGET,
          startDate,
          endDate,
          THRESHOLD
        );

      const receipt = await tx.wait();
      expect(receipt).to.not.be.null;

      // Project should be retrievable
      const projectId = ethers.id(
        ethers.solidityPacked(
          ["address", "string", "uint256"],
          [projectManager.address, PROJECT_NAME, receipt?.blockNumber]
        )
      );

      // Verify project was created (basic check - full verification in next test)
      const projectsCount = await lightGust.projectsCount();
      expect(projectsCount).to.equal(1);
    });

    it("Should retrieve project details", async function () {
      const startDate = Math.floor(Date.now() / 1000);
      const endDate = startDate + 30 * 24 * 60 * 60;

      const blockNum = await ethers.provider!.getBlockNumber();

      await lightGust
        .connect(projectManager)
        .createProject(
          PROJECT_NAME,
          BUDGET,
          startDate,
          endDate,
          THRESHOLD
        );

      const projectId = ethers.keccak256(
        ethers.solidityPacked(
          ["address", "string", "uint256"],
          [projectManager.address, PROJECT_NAME, blockNum + 1]
        )
      );

      const project = await lightGust.getProject(projectId);
      expect(project.name).to.equal(PROJECT_NAME);
      expect(project.manager).to.equal(projectManager.address);
      expect(project.active).to.be.true;
    });
  });

  describe("Time Entry Management", function () {
    let projectId: string;

    beforeEach(async function () {
      const startDate = Math.floor(Date.now() / 1000);
      const endDate = startDate + 30 * 24 * 60 * 60;

      const createTx = await lightGust
        .connect(projectManager)
        .createProject(
          PROJECT_NAME,
          BUDGET,
          startDate,
          endDate,
          THRESHOLD
        );

      const createReceipt = await createTx.wait();

      // Get created project ID from logs (or use deterministic hash)
      // For simplicity, use the deterministic hash calculated at that block.timestamp
      projectId = ethers.keccak256(
        ethers.solidityPacked(
          ["address", "string", "uint256"],
          [projectManager.address, PROJECT_NAME, createReceipt!.blockNumber]
        )
      );
    });

    it("Should log a time entry with encrypted values", async function () {
      // In a real scenario, these would be encrypted via FHEVM SDK
      // For testing, we use placeholder encrypted values
      const encryptedHours = ethers.AbiCoder.defaultAbiCoder().encode(
        ["uint64"],
        [8]
      );
      const hoursProof = "0x";
      
      const encryptedRate = ethers.AbiCoder.defaultAbiCoder().encode(
        ["uint64"],
        [12550] // $125.50 in cents
      );
      const rateProof = "0x";

      const description = "Frontend development work";

      const tx = await lightGust
        .connect(worker)
        .logTimeEntry(
          projectId,
          encryptedHours,
          hoursProof,
          encryptedRate,
          rateProof,
          description
        );

      const receipt = await tx.wait();
      expect(receipt).to.not.be.null;

      // Verify entry count increased
      const entriesCount = await lightGust.entriesCount();
      expect(entriesCount).to.equal(1);

      // Verify worker entries
      const workerEntriesCount = await lightGust.getWorkerEntriesCount(
        worker.address
      );
      expect(workerEntriesCount).to.equal(1);
    });

    it("Should prevent invalid time entries", async function () {
      const encryptedHours = ethers.AbiCoder.defaultAbiCoder().encode(
        ["uint64"],
        [8]
      );
      const hoursProof = "0x";
      
      const encryptedRate = ethers.AbiCoder.defaultAbiCoder().encode(
        ["uint64"],
        [12550]
      );
      const rateProof = "0x";

      // Description too long
      const longDescription = "a".repeat(201);

      await expect(
        lightGust
          .connect(worker)
          .logTimeEntry(
            projectId,
            encryptedHours,
            hoursProof,
            encryptedRate,
            rateProof,
            longDescription
          )
      ).to.be.revertedWith("Description too long");
    });

    it("Should delete a time entry", async function () {
      const encryptedHours = ethers.AbiCoder.defaultAbiCoder().encode(
        ["uint64"],
        [8]
      );
      const hoursProof = "0x";
      
      const encryptedRate = ethers.AbiCoder.defaultAbiCoder().encode(
        ["uint64"],
        [12550]
      );
      const rateProof = "0x";

      const tx = await lightGust
        .connect(worker)
        .logTimeEntry(projectId, encryptedHours, hoursProof, encryptedRate, rateProof, "Work");

      const receipt = await tx.wait();
      expect(receipt).to.not.be.null;

      const entryId = await lightGust.getWorkerEntry(worker.address, 0);

      await lightGust.connect(worker).deleteTimeEntry(entryId);

      const entry = await lightGust.getEntry(entryId);
      expect(entry.active).to.be.false;
    });
  });

  describe("Financial Authorization", function () {
    let projectId: string;

    beforeEach(async function () {
      const startDate = Math.floor(Date.now() / 1000);
      const endDate = startDate + 30 * 24 * 60 * 60;

      const blockNum = await ethers.provider!.getBlockNumber();

      const tx = await lightGust
        .connect(projectManager)
        .createProject(
          PROJECT_NAME,
          BUDGET,
          startDate,
          endDate,
          THRESHOLD
        );

      await tx.wait();

      projectId = ethers.keccak256(
        ethers.solidityPacked(
          ["address", "string", "uint256"],
          [projectManager.address, PROJECT_NAME, blockNum + 1]
        )
      );
    });

    it("Should grant authorization to CFO", async function () {
      const expiresAt = Math.floor(Date.now() / 1000) + 30 * 24 * 60 * 60;

      const tx = await lightGust
        .connect(projectManager)
        .grantAuthorization(projectId, cfo.address, expiresAt);

      const receipt = await tx.wait();
      expect(receipt).to.not.be.null;

      const authsCount = await lightGust.authorizationsCount();
      expect(authsCount).to.equal(1);
    });

    it("Should check authorization status", async function () {
      const expiresAt = Math.floor(Date.now() / 1000) + 30 * 24 * 60 * 60;

      await lightGust
        .connect(projectManager)
        .grantAuthorization(projectId, cfo.address, expiresAt);

      const isAuthorized = await lightGust.isAuthorized(
        cfo.address,
        projectId
      );
      expect(isAuthorized).to.be.true;
    });

    it("Should revoke authorization", async function () {
      const expiresAt = Math.floor(Date.now() / 1000) + 30 * 24 * 60 * 60;

      const grantTx = await lightGust
        .connect(projectManager)
        .grantAuthorization(projectId, cfo.address, expiresAt);

      await grantTx.wait();

      const authId = await lightGust.granteeAuthorizations(cfo.address, 0);

      await lightGust
        .connect(projectManager)
        .revokeAuthorization(authId);

      const isAuthorized = await lightGust.isAuthorized(
        cfo.address,
        projectId
      );
      expect(isAuthorized).to.be.false;
    });
  });

  describe("Budget Monitoring", function () {
    let projectId: string;

    beforeEach(async function () {
      const startDate = Math.floor(Date.now() / 1000);
      const endDate = startDate + 30 * 24 * 60 * 60;

      const blockNum = await ethers.provider!.getBlockNumber();

      const tx = await lightGust
        .connect(projectManager)
        .createProject(
          PROJECT_NAME,
          BUDGET,
          startDate,
          endDate,
          THRESHOLD
        );

      await tx.wait();

      projectId = ethers.keccak256(
        ethers.solidityPacked(
          ["address", "string", "uint256"],
          [projectManager.address, PROJECT_NAME, blockNum + 1]
        )
      );
    });

    it("Should trigger budget check on time entry", async function () {
      const encryptedHours = ethers.AbiCoder.defaultAbiCoder().encode(
        ["uint64"],
        [8]
      );
      const hoursProof = "0x";
      
      const encryptedRate = ethers.AbiCoder.defaultAbiCoder().encode(
        ["uint64"],
        [12550]
      );
      const rateProof = "0x";

      const tx = await lightGust
        .connect(worker)
        .logTimeEntry(
          projectId,
          encryptedHours,
          hoursProof,
          encryptedRate,
          rateProof,
          "Work"
        );

      const receipt = await tx.wait();
      expect(receipt).to.not.be.null;

      // Alert should be created
      const alertsCount = await lightGust.alertsCount();
      expect(alertsCount).to.equal(1);
    });
  });

  describe("Decryption Authorization", function () {
    let projectId: string;

    beforeEach(async function () {
      const startDate = Math.floor(Date.now() / 1000);
      const endDate = startDate + 30 * 24 * 60 * 60;

      const blockNum = await ethers.provider!.getBlockNumber();

      const tx = await lightGust
        .connect(projectManager)
        .createProject(
          PROJECT_NAME,
          BUDGET,
          startDate,
          endDate,
          THRESHOLD
        );

      await tx.wait();

      projectId = ethers.keccak256(
        ethers.solidityPacked(
          ["address", "string", "uint256"],
          [projectManager.address, PROJECT_NAME, blockNum + 1]
        )
      );
    });

    it("Should allow project manager to request decryption", async function () {
      const tx = await lightGust
        .connect(projectManager)
        .requestDecryption(projectId);

      const receipt = await tx.wait();
      expect(receipt).to.not.be.null;
    });

    it("Should allow authorized CFO to request decryption", async function () {
      const expiresAt = Math.floor(Date.now() / 1000) + 30 * 24 * 60 * 60;

      await lightGust
        .connect(projectManager)
        .grantAuthorization(projectId, cfo.address, expiresAt);

      const tx = await lightGust
        .connect(cfo)
        .requestDecryption(projectId);

      const receipt = await tx.wait();
      expect(receipt).to.not.be.null;
    });
  });
});

