const hre = require("hardhat");

async function main() {
  const networkName = hre.network.name;
  
  console.log("═".repeat(60));
  console.log("🚀 POIPOI Stablecoin Deployment");
  console.log("═".repeat(60));
  console.log(`📡 Network: ${networkName}`);
  
  if (networkName === "rsktestnet") {
    console.log("🔗 RPC: https://public-node.testnet.rsk.co");
    console.log("🔍 Explorer: https://explorer.testnet.rsk.co");
  } else if (networkName === "rskmainnet") {
    console.log("🔗 RPC: https://public-node.rsk.co");
    console.log("🔍 Explorer: https://explorer.rsk.co");
  }
  console.log("═".repeat(60) + "\n");

  const signers = await hre.ethers.getSigners();
  
  if (!signers || signers.length === 0) {
    console.error("❌ No wallet configured!");
    console.error("\nPlease check your .env file:");
    console.error("1. Make sure PRIVATE_KEY is set correctly");
    console.error("2. Remove '0x' prefix if present");
    console.error("3. Make sure the key is 64 characters long");
    console.error("\nExample .env file:");
    console.error("PRIVATE_KEY=abcdef1234567890abcdef1234567890abcdef1234567890abcdef1234567890");
    process.exit(1);
  }
  
  const deployer = signers[0];
  console.log("📍 Deployer address:", deployer.address);

  const balance = await hre.ethers.provider.getBalance(deployer.address);
  console.log("💰 Deployer balance:", hre.ethers.formatEther(balance), "RBTC\n");

  // Deploy Oracle Contract
  console.log("📡 Deploying Oracle contract...");
  const Oracle = await hre.ethers.getContractFactory("Oracle");
  const oracle = await Oracle.deploy();
  await oracle.waitForDeployment();
  const oracleAddress = await oracle.getAddress();
  console.log("✅ Oracle deployed to:", oracleAddress);

  // Deploy POIPOI Token Contract
  console.log("\n🪙 Deploying POIPOI Stablecoin contract...");
  const POIPOI = await hre.ethers.getContractFactory("POIPOI");
  
  // Yearly cap of 1,000,000 POI tokens
  const yearlyCap = 1_000_000;
  
  const poipoi = await POIPOI.deploy(yearlyCap, oracleAddress);
  await poipoi.waitForDeployment();
  const poipoiAddress = await poipoi.getAddress();
  console.log("✅ POIPOI deployed to:", poipoiAddress);

  // Display deployment summary
  console.log("\n" + "=".repeat(60));
  console.log("📋 DEPLOYMENT SUMMARY");
  console.log("=".repeat(60));
  console.log("Network:", hre.network.name);
  console.log("Oracle Address:", oracleAddress);
  console.log("POIPOI Address:", poipoiAddress);
  console.log("Yearly Cap:", yearlyCap.toLocaleString(), "POI");
  console.log("=".repeat(60));

  // Verify initial state
  console.log("\n🔍 Verifying deployment...");
  
  const totalSupply = await poipoi.totalSupply();
  console.log("Initial Supply:", hre.ethers.formatEther(totalSupply), "POI");
  
  const commodityValue = await oracle.getCommodityValue();
  console.log("Commodity Value:", hre.ethers.formatEther(commodityValue), "USD");
  
  const ownerBalance = await poipoi.balanceOf(deployer.address);
  console.log("Owner Balance:", hre.ethers.formatEther(ownerBalance), "POI");

  console.log("\n✨ Deployment completed successfully!");

  // Save deployment addresses for frontend
  const fs = require("fs");
  const deploymentInfo = {
    network: hre.network.name,
    chainId: hre.network.config.chainId,
    oracle: oracleAddress,
    poipoi: poipoiAddress,
    deployer: deployer.address,
    timestamp: new Date().toISOString()
  };

  // Ensure frontend directory exists
  if (!fs.existsSync("./frontend")) {
    fs.mkdirSync("./frontend", { recursive: true });
  }

  fs.writeFileSync(
    "./frontend/deployment.json",
    JSON.stringify(deploymentInfo, null, 2)
  );
  console.log("\n📝 Deployment info saved to frontend/deployment.json");
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error("❌ Deployment failed:", error);
    process.exit(1);
  });

