# POIPOI - Commodity-Backed Stablecoin on Rootstock

<div align="center">

◆ **POIPOI** ◆

*The Future of Stable Money*

A decentralized, commodity-backed stablecoin built on Rootstock, leveraging Bitcoin's security.

</div>

---

## Overview

POIPOI is a stablecoin designed to achieve near-zero volatility by being backed by real-world commodities (gold, silver, agricultural products) rather than fiat currencies. Built on Rootstock's Bitcoin-secured smart contract platform, POIPOI enables censorship-resistant value exchange and unlocks new DeFi use cases.

### Key Features

- **Commodity-Backed**: Pegged to real assets like gold, not fiat currencies
- **Bitcoin-Secured**: Built on Rootstock, leveraging Bitcoin's network security
- **Fully Decentralized**: No central authority, transparent operations
- **Oracle Integration**: Real-time commodity price feeds
- **DeFi Ready**: ERC20-compatible for seamless DeFi integration

---

## Project Structure

```
POIPOI/
├── contracts/
│   ├── POIPOI.sol          # Main stablecoin contract
│   └── Oracle.sol          # Commodity price oracle
├── scripts/
│   └── deploy.js           # Deployment script
├── test/
│   └── POIPOI.test.js      # Contract tests
├── frontend/
│   ├── index.html          # Main HTML page
│   ├── styles.css          # Styling
│   ├── app.js              # Frontend logic with Ethers.js
│   └── deployment.json     # Contract addresses (auto-generated)
├── hardhat.config.js       # Hardhat configuration
├── package.json            # Dependencies
└── README.md               # This file
```

---

## Prerequisites

- **Node.js** v18+ and npm
- **MetaMask** or another Web3 wallet
- **tRBTC** (Rootstock testnet tokens) for deployment

---

## Quick Start (RSK Testnet Deployment)

### Step 1: Install Dependencies

```bash
npm install
```

### Step 2: Compile Contracts

```bash
npm run compile
```

### Step 3: Run Tests

```bash
npm run test
```

### Step 4: Get Testnet RBTC

1. Open MetaMask and copy your wallet address
2. Visit the **[RSK Faucet](https://faucet.rsk.co/)**
3. Paste your address and request tRBTC
4. Wait a few minutes for the tokens to arrive

### Step 5: Configure Your Private Key

Create a `.env` file in the project root:

```env
PRIVATE_KEY=your_private_key_here_without_0x_prefix
```

> ⚠️ **Never share your private key!** To export from MetaMask: Account Details → Export Private Key

### Step 6: Deploy to RSK Testnet

```bash
npm run deploy:testnet
```

This will deploy both the Oracle and POIPOI contracts to RSK Testnet and save the addresses to `frontend/deployment.json`.

### Step 7: Launch Frontend

```bash
cd frontend
npx live-server --port=3000
```

Then open **http://localhost:3000** in your browser.

---

## Add RSK Testnet to MetaMask

The dApp will automatically prompt you to add RSK Testnet, or you can add it manually:

| Field | Value |
|-------|-------|
| **Network Name** | RSK Testnet |
| **RPC URL** | `https://public-node.testnet.rsk.co` |
| **Chain ID** | `31` |
| **Symbol** | `tRBTC` |
| **Explorer** | `https://explorer.testnet.rsk.co` |

---

## Smart Contracts

### POIPOI Token Contract

The main stablecoin contract with the following features:

- **ERC20 Compatible**: Standard token functions (transfer, approve, transferFrom)
- **Minting**: Owner can mint new tokens based on commodity backing
- **Burning**: Users can burn their tokens
- **Yearly Cap**: Limits total minting per year
- **Oracle Integration**: Minting requires positive commodity value from oracle

#### Key Functions

```solidity
function transfer(address to, uint256 amount) external returns (bool)
function approve(address spender, uint256 amount) external returns (bool)
function mint(uint256 amount) external onlyOwner
function burn(uint256 amount) external
function balanceOf(address account) external view returns (uint256)
```

### Oracle Contract

Provides commodity price data for the POIPOI token:

- **Price Updates**: Owner can update commodity values
- **Freshness Check**: Tracks when data was last updated
- **Access Control**: Only owner can update values

#### Key Functions

```solidity
function getCommodityValue() external view returns (uint256)
function updateCommodityValue(uint256 _commodityValue) external onlyOwner
function isDataFresh() external view returns (bool)
```

---

## Frontend Usage

### Connecting Your Wallet

1. Click "Connect Wallet" in the header
2. Approve the connection in MetaMask
3. Ensure you're on the correct network (RSK Testnet or local)

### Transferring POI Tokens

1. Enter the recipient address
2. Enter the amount to transfer
3. Click "Transfer" and confirm in MetaMask

### Viewing Oracle Data

The dashboard displays the current commodity value from the oracle. Click "Refresh Data" to fetch the latest value.

### Owner Functions

If you're the contract owner, you'll see additional cards:

- **Mint Tokens**: Create new POI tokens
- **Update Oracle**: Set new commodity value

---

## Gas Estimates

| Operation | Estimated Gas |
|-----------|---------------|
| Deploy Oracle | ~200,000 |
| Deploy POIPOI | ~300,000 |
| Transfer | ~50,000 |
| Mint | ~80,000 |
| Burn | ~40,000 |
| Update Oracle | ~30,000 |

---

## Network Configuration

### Rootstock Testnet

| Parameter | Value |
|-----------|-------|
| Chain ID | 31 |
| RPC URL | https://public-node.testnet.rsk.co |
| Explorer | https://explorer.testnet.rsk.co |
| Gas Price | 0.06 gwei |

### Rootstock Mainnet

| Parameter | Value |
|-----------|-------|
| Chain ID | 30 |
| RPC URL | https://public-node.rsk.co |
| Explorer | https://explorer.rsk.co |
| Gas Price | 0.06 gwei |

---

## Development Commands

```bash
# Compile contracts
npm run compile

# Run tests
npm run test

# Start local node
npm run node

# Deploy locally
npm run deploy:local

# Deploy to RSK testnet
npm run deploy:testnet

# Start frontend server
npm run frontend
```

---

## Roadmap

- [x] **Phase 1**: Technical Development - Smart contracts and oracle
- [ ] **Phase 2**: Community Building - Ecosystem partnerships
- [ ] **Phase 3**: Security Audits - Third-party audits
- [ ] **Phase 4**: Mainnet Launch - Deploy to RSK mainnet
- [ ] **Phase 5**: DeFi Integration - DEX listings, lending protocols

---

## Security Considerations

⚠️ **This is a demonstration project.** For production use:

1. Conduct thorough security audits
2. Implement multi-sig ownership
3. Use decentralized oracle networks (Chainlink, etc.)
4. Add timelock for critical functions
5. Implement emergency pause functionality

---

## License

This project is licensed under the GPL-3.0 License.

---

<div align="center">

**Built with ❤️ on Rootstock**

*Powered by Bitcoin Security*

</div>

