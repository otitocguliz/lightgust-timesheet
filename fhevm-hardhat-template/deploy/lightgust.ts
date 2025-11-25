import { HardhatRuntimeEnvironment } from "hardhat/types";
import { DeployFunction } from "hardhat-deploy/types";

const deploy: DeployFunction = async function (hre: HardhatRuntimeEnvironment) {
  const { ethers, deployments, getNamedAccounts } = hre;
  const { deploy: deployContract } = deployments;
  const { deployer } = await getNamedAccounts();

  console.log(`\n🚀 Deploying LightGustTimesheet to ${hre.network.name}...`);

  const deployment = await deployContract("LightGustTimesheet", {
    from: deployer,
    args: [],
    log: true,
    waitConfirmations: hre.network.name === "localhost" ? 0 : 1,
  });

  console.log(`✅ LightGustTimesheet deployed to: ${deployment.address}`);
  console.log(`📝 Transaction: ${deployment.transactionHash}`);
  console.log(`\n✨ Deployment complete!`);

  return true;
};

deploy.id = "LightGustTimesheet";
deploy.tags = ["LightGustTimesheet"];
export default deploy;

