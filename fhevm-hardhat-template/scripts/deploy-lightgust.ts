import { ethers } from "hardhat";

async function main() {
  console.log("🚀 Deploying LightGustTimesheet...");

  const [deployer] = await ethers.getSigners();
  const balance = await ethers.provider.getBalance(deployer.address);
  console.log("📍 Deployer:", deployer.address);
  console.log("💰 Balance:", ethers.formatEther(balance), "ETH");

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


