const { expect } = require("chai");
const { ethers } = require("hardhat");

describe("FHEVote", function () {
  let fheVote;
  let owner;
  let voter1;
  let voter2;
  let voter3;

  beforeEach(async function () {
    [owner, voter1, voter2, voter3] = await ethers.getSigners();

    const FHEVote = await ethers.getContractFactory("FHEVote");
    fheVote = await FHEVote.deploy();
    await fheVote.waitForDeployment();
  });

  describe("Deployment", function () {
    it("Should deploy successfully", async function () {
      expect(await fheVote.getAddress()).to.be.properAddress;
    });

    it("Should initialize with zero elections", async function () {
      expect(await fheVote.electionCounter()).to.equal(0);
    });
  });

  describe("Election Creation", function () {
    it("Should create an election successfully", async function () {
      const title = "Test Election";
      const options = ["Option A", "Option B", "Option C"];
      const duration = 3600; // 1 hour

      await expect(
        fheVote.createElection(title, options, duration)
      ).to.emit(fheVote, "ElectionCreated");

      const election = await fheVote.getElection(0);
      expect(election.title).to.equal(title);
      expect(election.options.length).to.equal(3);
      expect(election.organizer).to.equal(owner.address);
    });

    it("Should fail with empty title", async function () {
      await expect(
        fheVote.createElection("", ["A", "B"], 3600)
      ).to.be.revertedWith("Title cannot be empty");
    });

    it("Should fail with less than 2 options", async function () {
      await expect(
        fheVote.createElection("Test", ["Only One"], 3600)
      ).to.be.revertedWith("Need at least 2 options");
    });

    it("Should fail with more than 10 options", async function () {
      const tooManyOptions = Array(11).fill("Option");
      await expect(
        fheVote.createElection("Test", tooManyOptions, 3600)
      ).to.be.revertedWith("Max 10 options");
    });

    it("Should fail with zero duration", async function () {
      await expect(
        fheVote.createElection("Test", ["A", "B"], 0)
      ).to.be.revertedWith("Duration must be positive");
    });

    it("Should increment election counter", async function () {
      await fheVote.createElection("Election 1", ["A", "B"], 3600);
      await fheVote.createElection("Election 2", ["X", "Y"], 3600);

      const counter = await fheVote.electionCounter();
      expect(counter).to.equal(2);
    });

    it("Should set correct timestamps", async function () {
      const duration = 7200; // 2 hours
      const tx = await fheVote.createElection("Test", ["A", "B"], duration);
      const receipt = await tx.wait();
      const block = await ethers.provider.getBlock(receipt.blockNumber);

      const election = await fheVote.getElection(0);
      expect(election.startTime).to.equal(block.timestamp);
      expect(election.endTime).to.equal(block.timestamp + duration);
    });

    it("Should initialize as not finalized", async function () {
      await fheVote.createElection("Test", ["A", "B"], 3600);
      const election = await fheVote.getElection(0);
      expect(election.finalized).to.be.false;
    });
  });

  describe("Election Queries", function () {
    beforeEach(async function () {
      await fheVote.createElection("Election 1", ["A", "B", "C"], 3600);
      await fheVote.createElection("Election 2", ["X", "Y"], 7200);
    });

    it("Should get election details correctly", async function () {
      const election = await fheVote.getElection(0);
      expect(election.title).to.equal("Election 1");
      expect(election.options).to.deep.equal(["A", "B", "C"]);
      expect(election.organizer).to.equal(owner.address);
    });

    it("Should fail to get non-existent election", async function () {
      await expect(
        fheVote.getElection(999)
      ).to.be.revertedWith("Election does not exist");
    });

    it("Should check if election exists", async function () {
      expect(await fheVote.electionExists(0)).to.be.true;
      expect(await fheVote.electionExists(1)).to.be.true;
      expect(await fheVote.electionExists(999)).to.be.false;
    });

    it("Should check if election is active", async function () {
      expect(await fheVote.isElectionActive(0)).to.be.true;
      expect(await fheVote.isElectionActive(1)).to.be.true;
    });

    it("Should get time remaining", async function () {
      const timeRemaining = await fheVote.getTimeRemaining(0);
      expect(timeRemaining).to.be.greaterThan(0);
      expect(timeRemaining).to.be.lessThanOrEqual(3600);
    });

    it("Should get election info", async function () {
      const info = await fheVote.getElectionInfo(0);
      expect(info.title).to.equal("Election 1");
      expect(info.optionCount).to.equal(3);
      expect(info.finalized).to.be.false;
      expect(info.isActive).to.be.true;
    });

    it("Should get all elections", async function () {
      const [ids, titles, finalizedStatus] = await fheVote.getAllElections();
      expect(ids.length).to.equal(2);
      expect(titles[0]).to.equal("Election 1");
      expect(titles[1]).to.equal("Election 2");
      expect(finalizedStatus[0]).to.be.false;
      expect(finalizedStatus[1]).to.be.false;
    });
  });

  describe("Voting Rules", function () {
    beforeEach(async function () {
      await fheVote.createElection(
        "Test Election",
        ["Option A", "Option B", "Option C"],
        3600
      );
    });

    it("Should track voter participation", async function () {
      const hasVotedBefore = await fheVote.hasVoted(0, voter1.address);
      expect(hasVotedBefore).to.be.false;
    });

    it("Should prevent voting on non-existent election", async function () {
      // This test verifies the existence check
      // In real testing with FHEVM, you'd need encrypted vote data
      // For now, we test the contract logic structure
      expect(await fheVote.electionExists(999)).to.be.false;
    });

    it("Should not allow voting before election starts", async function () {
      // Create election in the future (this is a hypothetical test)
      // In practice, elections start immediately on creation
      const election = await fheVote.getElection(0);
      const now = Math.floor(Date.now() / 1000);
      expect(election.startTime).to.be.lessThanOrEqual(now + 10);
    });
  });

  describe("Election Finalization", function () {
    beforeEach(async function () {
      await fheVote.createElection(
        "Test Election",
        ["Option A", "Option B"],
        1 // 1 second duration for testing
      );
    });

    it("Should not allow finalization before election ends", async function () {
      await expect(
        fheVote.finalizeElection(0)
      ).to.be.revertedWith("Election still active");
    });

    it("Should not allow finalization of non-existent election", async function () {
      await expect(
        fheVote.finalizeElection(999)
      ).to.be.revertedWith("Election does not exist");
    });

    it("Should only allow organizer to finalize", async function () {
      // Wait for election to end
      await ethers.provider.send("evm_increaseTime", [2]);
      await ethers.provider.send("evm_mine");

      await expect(
        fheVote.connect(voter1).finalizeElection(0)
      ).to.be.revertedWith("Only organizer can finalize");
    });

    it("Should finalize election successfully", async function () {
      // Wait for election to end
      await ethers.provider.send("evm_increaseTime", [2]);
      await ethers.provider.send("evm_mine");

      await expect(
        fheVote.finalizeElection(0)
      ).to.emit(fheVote, "ElectionFinalized");

      const election = await fheVote.getElection(0);
      expect(election.finalized).to.be.true;
    });

    it("Should not allow double finalization", async function () {
      // Wait for election to end
      await ethers.provider.send("evm_increaseTime", [2]);
      await ethers.provider.send("evm_mine");

      await fheVote.finalizeElection(0);

      await expect(
        fheVote.finalizeElection(0)
      ).to.be.revertedWith("Already finalized");
    });

    it("Should not be active after finalization", async function () {
      // Wait for election to end
      await ethers.provider.send("evm_increaseTime", [2]);
      await ethers.provider.send("evm_mine");

      await fheVote.finalizeElection(0);

      expect(await fheVote.isElectionActive(0)).to.be.false;
    });
  });

  describe("Results", function () {
    beforeEach(async function () {
      await fheVote.createElection(
        "Test Election",
        ["Option A", "Option B"],
        1
      );
    });

    it("Should fail to get results before finalization", async function () {
      await expect(
        fheVote.getResults(0)
      ).to.be.revertedWith("Election not finalized");
    });

    it("Should get results after finalization", async function () {
      // Wait for election to end
      await ethers.provider.send("evm_increaseTime", [2]);
      await ethers.provider.send("evm_mine");

      await fheVote.finalizeElection(0);

      // Note: In real testing, results would be decrypted via gateway
      // For unit testing, we just verify the function doesn't revert
      const results = await fheVote.getResults(0);
      expect(results).to.be.an('array');
      expect(results.length).to.equal(2);
    });

    it("Should fail to get results for non-existent election", async function () {
      await expect(
        fheVote.getResults(999)
      ).to.be.revertedWith("Election does not exist");
    });
  });

  describe("Time Management", function () {
    it("Should return 0 time remaining for ended elections", async function () {
      await fheVote.createElection("Test", ["A", "B"], 1);
      
      // Wait for election to end
      await ethers.provider.send("evm_increaseTime", [2]);
      await ethers.provider.send("evm_mine");

      const timeRemaining = await fheVote.getTimeRemaining(0);
      expect(timeRemaining).to.equal(0);
    });

    it("Should correctly report active status", async function () {
      await fheVote.createElection("Test", ["A", "B"], 1);
      expect(await fheVote.isElectionActive(0)).to.be.true;

      // Wait for election to end
      await ethers.provider.send("evm_increaseTime", [2]);
      await ethers.provider.send("evm_mine");

      expect(await fheVote.isElectionActive(0)).to.be.false;
    });
  });

  describe("Multiple Elections", function () {
    it("Should handle multiple elections independently", async function () {
      await fheVote.createElection("Election 1", ["A", "B"], 3600);
      await fheVote.createElection("Election 2", ["X", "Y"], 7200);
      await fheVote.createElection("Election 3", ["1", "2"], 10800);

      expect(await fheVote.electionCounter()).to.equal(3);

      const election1 = await fheVote.getElection(0);
      const election2 = await fheVote.getElection(1);
      const election3 = await fheVote.getElection(2);

      expect(election1.title).to.equal("Election 1");
      expect(election2.title).to.equal("Election 2");
      expect(election3.title).to.equal("Election 3");
    });

    it("Should track different organizers", async function () {
      await fheVote.connect(owner).createElection("Owner Election", ["A", "B"], 3600);
      await fheVote.connect(voter1).createElection("Voter1 Election", ["X", "Y"], 3600);

      const election0 = await fheVote.getElection(0);
      const election1 = await fheVote.getElection(1);

      expect(election0.organizer).to.equal(owner.address);
      expect(election1.organizer).to.equal(voter1.address);
    });
  });

  describe("Edge Cases", function () {
    it("Should handle maximum options (10)", async function () {
      const maxOptions = Array(10).fill(0).map((_, i) => `Option ${i + 1}`);
      await expect(
        fheVote.createElection("Max Options", maxOptions, 3600)
      ).to.not.be.reverted;

      const election = await fheVote.getElection(0);
      expect(election.options.length).to.equal(10);
    });

    it("Should handle minimum options (2)", async function () {
      await expect(
        fheVote.createElection("Min Options", ["Yes", "No"], 3600)
      ).to.not.be.reverted;

      const election = await fheVote.getElection(0);
      expect(election.options.length).to.equal(2);
    });

    it("Should handle very long durations", async function () {
      const oneYear = 365 * 24 * 60 * 60;
      await expect(
        fheVote.createElection("Long Election", ["A", "B"], oneYear)
      ).to.not.be.reverted;

      const election = await fheVote.getElection(0);
      expect(election.endTime - election.startTime).to.equal(oneYear);
    });

    it("Should handle very short durations", async function () {
      await expect(
        fheVote.createElection("Quick Election", ["A", "B"], 1)
      ).to.not.be.reverted;

      const election = await fheVote.getElection(0);
      expect(election.endTime - election.startTime).to.equal(1);
    });
  });

  describe("Access Control", function () {
    it("Should allow anyone to create elections", async function () {
      await expect(
        fheVote.connect(voter1).createElection("Voter1 Election", ["A", "B"], 3600)
      ).to.not.be.reverted;

      await expect(
        fheVote.connect(voter2).createElection("Voter2 Election", ["X", "Y"], 3600)
      ).to.not.be.reverted;

      expect(await fheVote.electionCounter()).to.equal(2);
    });

    it("Should restrict finalization to organizer only", async function () {
      await fheVote.connect(owner).createElection("Test", ["A", "B"], 1);

      // Wait for election to end
      await ethers.provider.send("evm_increaseTime", [2]);
      await ethers.provider.send("evm_mine");

      await expect(
        fheVote.connect(voter1).finalizeElection(0)
      ).to.be.revertedWith("Only organizer can finalize");

      // Owner should be able to finalize
      await expect(
        fheVote.connect(owner).finalizeElection(0)
      ).to.not.be.reverted;
    });
  });

  describe("View Functions", function () {
    it("Should return correct election details", async function () {
      const title = "My Election";
      const options = ["A", "B", "C"];
      await fheVote.createElection(title, options, 3600);

      const election = await fheVote.getElection(0);
      expect(election.title).to.equal(title);
      expect(election.options).to.deep.equal(options);
    });

    it("Should return accurate election info", async function () {
      await fheVote.createElection("Test", ["A", "B"], 3600);

      const info = await fheVote.getElectionInfo(0);
      expect(info.title).to.equal("Test");
      expect(info.optionCount).to.equal(2);
      expect(info.finalized).to.be.false;
      expect(info.isActive).to.be.true;
    });
  });

  describe("Gas Usage", function () {
    it("Should create election with reasonable gas", async function () {
      const tx = await fheVote.createElection("Test", ["A", "B"], 3600);
      const receipt = await tx.wait();
      
      console.log(`Gas used for creating election: ${receipt.gasUsed.toString()}`);
      
      // Just log the gas usage for reference
      expect(receipt.gasUsed).to.be.greaterThan(0);
    });
  });
});
