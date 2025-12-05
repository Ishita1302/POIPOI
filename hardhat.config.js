require("@nomicfoundation/hardhat-toolbox");
require("dotenv").config();

// Helper to format private key (add 0x prefix if missing)
function getAccounts() {
  const privateKey = process.env.PRIVATE_KEY;
  if (!privateKey) return [];
  
  // Add 0x prefix if not present
  const formattedKey = privateKey.startsWith("0x") ? privateKey : `0x${privateKey}`;
  return [formattedKey];
}

/** @type import('hardhat/config').HardhatUserConfig */
module.exports = {
  solidity: {
    version: "0.8.20",
    settings: {
      optimizer: {
        enabled: true,
        runs: 200
      }
    }
  },
  networks: {
    hardhat: {
      chainId: 31337
    },
    localhost: {
      url: "http://127.0.0.1:8545",
      chainId: 31337
    },
    rsktestnet: {
      url: "https://public-node.testnet.rsk.co",
      chainId: 31,
      gasPrice: 60000000,
      accounts: getAccounts()
    },
    rskmainnet: {
      url: "https://public-node.rsk.co",
      chainId: 30,
      gasPrice: 60000000,
      accounts: getAccounts()
    }
  },
  paths: {
    sources: "./contracts",
    tests: "./test",
    cache: "./cache",
    artifacts: "./artifacts"
  }
};

