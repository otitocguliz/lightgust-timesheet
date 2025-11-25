import { task } from "hardhat/config";
import { HardhatRuntimeEnvironment } from "hardhat/types";

task("deploy-light-gust", "Deploy LightGustTimesheet contract")
  .setAction(async (args, hre: HardhatRuntimeEnvironment) => {
    const { ethers, network } = hre;

    console.log(`\n🚀 Deploying LightGustTimesheet to ${network.name}...`);

    const [deployer] = await ethers.getSigners();
    console.log(`📍 Deployer: ${deployer.address}`);

    const LightGustTimesheet = await ethers.getContractFactory(
      "LightGustTimesheet"
    );

    const contract = await LightGustTimesheet.deploy();
    await contract.waitForDeployment();

    const address = await contract.getAddress();
    console.log(`\n✅ LightGustTimesheet deployed to: ${address}`);
    console.log(`📝 TX: ${contract.deploymentTransaction()?.hash}`);

    // Save deployment info
    const fs = require("fs");
    const path = require("path");

    const deploymentDir = path.join(
      __dirname,
      "..",
      "deployments",
      network.name
    );

    if (!fs.existsSync(deploymentDir)) {
      fs.mkdirSync(deploymentDir, { recursive: true });
    }

    const deploymentFile = path.join(deploymentDir, "LightGustTimesheet.json");
    const artifacts = await hre.artifacts.readArtifact("LightGustTimesheet");

    const deployment = {
      address: address,
      abi: artifacts.abi,
      blockNumber: await ethers.provider.getBlockNumber(),
      transactionHash: contract.deploymentTransaction()?.hash,
    };

    fs.writeFileSync(deploymentFile, JSON.stringify(deployment, null, 2));
    console.log(`📄 Saved to: ${deploymentFile}`);

    console.log(`\n✨ Deployment complete!`);
  });

