const hre = require("hardhat");

async function main() {
  const [deployer] = await hre.ethers.getSigners();
  
  console.log("Deployer address:", deployer.address);
  
  const balance = await hre.ethers.provider.getBalance(deployer.address);
  const balanceInEth = hre.ethers.formatEther(balance);
  
  console.log("Balance:", balanceInEth, "ETH");
  
  if (parseFloat(balanceInEth) < 0.1) {
    console.warn("\n⚠️  WARNING: Balance is low! You may need more ETH for deployment.");
    console.log("Get Sepolia ETH from:");
    console.log("- https://sepoliafaucet.com");
    console.log("- https://www.alchemy.com/faucets/ethereum-sepolia");
  } else {
    console.log("\n✅ Balance is sufficient for deployment.");
  }
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });



