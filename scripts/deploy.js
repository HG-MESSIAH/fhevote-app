const hre = require("hardhat");

async function main() {
  console.log("Deploying FHEVote contract...");

  const FHEVote = await hre.ethers.getContractFactory("FHEVote");
  const fheVote = await FHEVote.deploy();
  
  await fheVote.waitForDeployment();
  
  const address = await fheVote.getAddress();
  
  console.log(`FHEVote deployed to: ${address}`);
  
  const fs = require("fs");
  const deploymentInfo = {
    address: address,
    network: hre.network.name,
    deployer: (await hre.ethers.getSigners())[0].address,
    timestamp: new Date().toISOString(),
  };
  
  fs.writeFileSync(
    "./deployment.json",
    JSON.stringify(deploymentInfo, null, 2)
  );
  
  console.log("Deployment info saved to deployment.json");
  
  if (process.env.CREATE_TEST_ELECTION === "true") {
    console.log("\nCreating test election...");
    const tx = await fheVote.createElection(
      "Test Election",
      ["Option A", "Option B", "Option C"],
      3600
    );
    await tx.wait();
    console.log("Test election created!");
  }
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
