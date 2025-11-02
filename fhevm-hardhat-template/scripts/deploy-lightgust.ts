import { ethers } from "hardhat";

async function main() {
  console.log("🚀 Deploying LightGustTimesheet...");

  const [deployer] = await ethers.getSigners();
  console.log("📍 Deployer:", deployer.address);

  const LightGustTimesheet = await ethers.getContractFactory("LightGustTimesheet");
  const contract = await LightGustTimesheet.deploy();
  await contract.waitForDeployment();

  const address = await contract.getAddress();
  console.log("✅ LightGustTimesheet deployed to:", address);
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });


