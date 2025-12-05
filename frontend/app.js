// ===== POIPOI dApp - Frontend Application =====

// Contract ABIs (simplified for frontend)
const POIPOI_ABI = [
    "function name() view returns (string)",
    "function symbol() view returns (string)",
    "function decimals() view returns (uint8)",
    "function totalSupply() view returns (uint256)",
    "function balanceOf(address) view returns (uint256)",
    "function owner() view returns (address)",
    "function yearlyCap() view returns (uint256)",
    "function mintedThisYear() view returns (uint256)",
    "function remainingMintableThisYear() view returns (uint256)",
    "function transfer(address to, uint256 amount) returns (bool)",
    "function approve(address spender, uint256 amount) returns (bool)",
    "function mint(uint256 amount)",
    "function burn(uint256 amount)",
    "event Transfer(address indexed from, address indexed to, uint256 value)",
    "event Minted(address indexed to, uint256 amount)"
];

const ORACLE_ABI = [
    "function owner() view returns (address)",
    "function getCommodityValue() view returns (uint256)",
    "function getLastUpdated() view returns (uint256)",
    "function isDataFresh() view returns (bool)",
    "function updateCommodityValue(uint256 _commodityValue)",
    "event CommodityValueUpdated(uint256 oldValue, uint256 newValue, uint256 timestamp)"
];

// App State
let provider = null;
let signer = null;
let poipoiContract = null;
let oracleContract = null;
let userAddress = null;
let deployment = null;

// Network configurations
const NETWORKS = {
    31: { name: "RSK Testnet", symbol: "tRBTC", explorer: "https://explorer.testnet.rsk.co" },
    30: { name: "RSK Mainnet", symbol: "RBTC", explorer: "https://explorer.rsk.co" }
};

// Required network for this dApp
const REQUIRED_CHAIN_ID = 31; // RSK Testnet

// ===== Initialization =====
document.addEventListener("DOMContentLoaded", async () => {
    console.log("🚀 POIPOI dApp Initializing...");
    
    // Check if running via file:// protocol
    if (window.location.protocol === "file:") {
        console.warn("⚠️ Running via file:// protocol - MetaMask won't work!");
        showFileProtocolWarning();
    }
    
    // Load deployment info
    await loadDeploymentInfo();
    
    // Setup event listeners
    setupEventListeners();
    
    // Check if already connected
    if (window.ethereum) {
        const accounts = await window.ethereum.request({ method: "eth_accounts" });
        if (accounts.length > 0) {
            await connectWallet();
        }
    }
});

// ===== Show File Protocol Warning =====
function showFileProtocolWarning() {
    const warning = document.createElement("div");
    warning.innerHTML = `
        <div style="position: fixed; top: 0; left: 0; right: 0; background: linear-gradient(135deg, #dc143c, #8b0000); color: white; padding: 1rem 2rem; z-index: 9999; text-align: center; font-family: 'Syne', sans-serif;">
            <strong>⚠️ MetaMask Cannot Connect!</strong><br>
            <span style="font-size: 0.9rem;">You're viewing this page as a file. Please start a local server:</span><br>
            <code style="background: rgba(0,0,0,0.3); padding: 0.25rem 0.5rem; border-radius: 4px; margin-top: 0.5rem; display: inline-block;">
                cd frontend && npx live-server --port=3000
            </code>
            <br><span style="font-size: 0.85rem; opacity: 0.8;">Then open <strong>http://localhost:3000</strong></span>
        </div>
    `;
    document.body.prepend(warning);
}

// ===== Load Deployment Info =====
async function loadDeploymentInfo() {
    try {
        const response = await fetch("deployment.json");
        if (response.ok) {
            deployment = await response.json();
            document.getElementById("poipoiAddress").textContent = deployment.poipoi;
            document.getElementById("oracleAddress").textContent = deployment.oracle;
            console.log("✅ Deployment info loaded:", deployment);
        }
    } catch (error) {
        console.log("ℹ️ No deployment info found. Deploy contracts first.");
    }
}

// ===== Event Listeners =====
function setupEventListeners() {
    // Connect wallet button
    document.getElementById("connectBtn").addEventListener("click", connectWallet);
    
    // Transfer button
    document.getElementById("transferBtn").addEventListener("click", transferTokens);
    
    // Refresh oracle button
    document.getElementById("refreshOracleBtn").addEventListener("click", refreshOracleData);
    
    // Mint button
    document.getElementById("mintBtn").addEventListener("click", mintTokens);
    
    // Update oracle button
    document.getElementById("updateOracleBtn").addEventListener("click", updateOracleValue);
    
    // Handle account changes
    if (window.ethereum) {
        window.ethereum.on("accountsChanged", handleAccountsChanged);
        window.ethereum.on("chainChanged", () => window.location.reload());
    }
}

// ===== Wallet Connection =====
async function connectWallet() {
    // Check if page is loaded via file:// protocol
    if (window.location.protocol === "file:") {
        showToast("Please serve this page via HTTP server, not file://. Run: npx live-server in the frontend folder.", "error");
        alert("⚠️ MetaMask cannot work with file:// URLs.\n\nPlease start a local server:\n\n1. Open terminal in the project folder\n2. Run: cd frontend\n3. Run: npx live-server --port=3000\n4. Open http://localhost:3000 in your browser");
        return;
    }
    
    if (!window.ethereum) {
        showToast("Please install MetaMask or another Web3 wallet!", "error");
        alert("MetaMask not detected!\n\n1. Install MetaMask from metamask.io\n2. Refresh this page after installation");
        return;
    }
    
    try {
        showToast("Connecting wallet...", "info");
        
        // Request account access
        const accounts = await window.ethereum.request({ 
            method: "eth_requestAccounts" 
        });
        
        // Setup provider and signer
        provider = new ethers.BrowserProvider(window.ethereum);
        signer = await provider.getSigner();
        userAddress = accounts[0];
        
        // Get network info
        const network = await provider.getNetwork();
        const chainId = Number(network.chainId);
        
        // Check if on RSK Testnet
        if (chainId !== REQUIRED_CHAIN_ID) {
            showToast("Switching to RSK Testnet...", "info");
            await switchToRSKTestnet();
            return;
        }
        
        // Update UI
        updateConnectionStatus(true, chainId);
        
        // Initialize contracts if deployment exists
        if (deployment) {
            await initializeContracts();
        }
        
        // Update all data
        await updateAllData();
        
        showToast("Connected to RSK Testnet!", "success");
        
    } catch (error) {
        console.error("Connection error:", error);
        showToast("Failed to connect wallet: " + error.message, "error");
    }
}

// ===== Switch to RSK Testnet =====
async function switchToRSKTestnet() {
    try {
        // Try to switch to RSK Testnet
        await window.ethereum.request({
            method: "wallet_switchEthereumChain",
            params: [{ chainId: "0x1f" }] // 31 in hex
        });
        // Reconnect after switching
        setTimeout(() => connectWallet(), 1000);
    } catch (switchError) {
        // Chain not added, add it
        if (switchError.code === 4902) {
            try {
                await window.ethereum.request({
                    method: "wallet_addEthereumChain",
                    params: [{
                        chainId: "0x1f", // 31 in hex
                        chainName: "RSK Testnet",
                        nativeCurrency: {
                            name: "Test RBTC",
                            symbol: "tRBTC",
                            decimals: 18
                        },
                        rpcUrls: ["https://public-node.testnet.rsk.co"],
                        blockExplorerUrls: ["https://explorer.testnet.rsk.co"]
                    }]
                });
                // Reconnect after adding
                setTimeout(() => connectWallet(), 1000);
            } catch (addError) {
                console.error("Failed to add RSK Testnet:", addError);
                showToast("Failed to add RSK Testnet to MetaMask", "error");
            }
        } else {
            console.error("Failed to switch network:", switchError);
            showToast("Please switch to RSK Testnet manually in MetaMask", "error");
        }
    }
}

// ===== Initialize Contracts =====
async function initializeContracts() {
    if (!deployment || !signer) return;
    
    try {
        poipoiContract = new ethers.Contract(deployment.poipoi, POIPOI_ABI, signer);
        oracleContract = new ethers.Contract(deployment.oracle, ORACLE_ABI, signer);
        
        console.log("✅ Contracts initialized");
        
        // Check if user is owner
        await checkOwnerStatus();
        
    } catch (error) {
        console.error("Contract initialization error:", error);
    }
}

// ===== Check Owner Status =====
async function checkOwnerStatus() {
    if (!poipoiContract || !oracleContract || !userAddress) return;
    
    try {
        const poipoiOwner = await poipoiContract.owner();
        const oracleOwner = await oracleContract.owner();
        
        const isPoipoiOwner = poipoiOwner.toLowerCase() === userAddress.toLowerCase();
        const isOracleOwner = oracleOwner.toLowerCase() === userAddress.toLowerCase();
        
        // Show/hide owner-only cards
        document.getElementById("mintCard").style.display = isPoipoiOwner ? "flex" : "none";
        document.getElementById("oracleUpdateCard").style.display = isOracleOwner ? "flex" : "none";
        
        if (isPoipoiOwner) {
            await updateMintInfo();
        }
        
    } catch (error) {
        console.error("Owner check error:", error);
    }
}

// ===== Update All Data =====
async function updateAllData() {
    await Promise.all([
        updateBalances(),
        updateTotalSupply(),
        refreshOracleData()
    ]);
}

// ===== Update Connection Status =====
function updateConnectionStatus(connected, chainId) {
    const statusEl = document.getElementById("connectionStatus");
    const connectBtn = document.getElementById("connectBtn");
    const walletCard = document.getElementById("walletCard");
    const networkBadge = document.getElementById("networkBadge");
    
    if (connected) {
        statusEl.classList.add("connected");
        statusEl.innerHTML = `<div class="status-dot"></div><span>Connected</span>`;
        
        connectBtn.innerHTML = `<span class="btn-icon">⬡</span>${truncateAddress(userAddress)}`;
        
        walletCard.style.display = "block";
        document.getElementById("walletAddress").textContent = userAddress;
        
        const network = NETWORKS[chainId] || { name: `Chain ${chainId}`, symbol: "ETH" };
        networkBadge.textContent = network.name;
        
        document.getElementById("transferBtn").disabled = false;
        
    } else {
        statusEl.classList.remove("connected");
        statusEl.innerHTML = `<div class="status-dot"></div><span>Not Connected</span>`;
        
        connectBtn.innerHTML = `<span class="btn-icon">⬡</span>Connect Wallet`;
        
        walletCard.style.display = "none";
        document.getElementById("transferBtn").disabled = true;
    }
}

// ===== Update Balances =====
async function updateBalances() {
    if (!provider || !userAddress) return;
    
    try {
        // Get RBTC balance
        const rbtcBalance = await provider.getBalance(userAddress);
        document.getElementById("rbtcBalance").textContent = 
            parseFloat(ethers.formatEther(rbtcBalance)).toFixed(4);
        
        // Get POI balance if contract is available
        if (poipoiContract) {
            const poiBalance = await poipoiContract.balanceOf(userAddress);
            document.getElementById("poiBalance").textContent = 
                parseFloat(ethers.formatEther(poiBalance)).toFixed(4);
        }
        
    } catch (error) {
        console.error("Balance update error:", error);
    }
}

// ===== Update Total Supply =====
async function updateTotalSupply() {
    if (!poipoiContract) {
        document.getElementById("totalSupply").textContent = "--";
        return;
    }
    
    try {
        const totalSupply = await poipoiContract.totalSupply();
        const formatted = parseFloat(ethers.formatEther(totalSupply)).toLocaleString();
        document.getElementById("totalSupply").textContent = formatted + " POI";
        
    } catch (error) {
        console.error("Total supply update error:", error);
    }
}

// ===== Refresh Oracle Data =====
async function refreshOracleData() {
    if (!oracleContract) {
        document.getElementById("oracleValue").textContent = "--";
        document.getElementById("commodityValue").textContent = "--";
        return;
    }
    
    try {
        const commodityValue = await oracleContract.getCommodityValue();
        const isFresh = await oracleContract.isDataFresh();
        
        const formatted = parseFloat(ethers.formatEther(commodityValue)).toFixed(2);
        document.getElementById("oracleValue").textContent = "$" + formatted;
        document.getElementById("commodityValue").textContent = "$" + formatted;
        
        const freshnessEl = document.getElementById("oracleFreshness");
        freshnessEl.className = "oracle-freshness " + (isFresh ? "fresh" : "stale");
        freshnessEl.innerHTML = `
            <span class="freshness-dot"></span>
            <span>${isFresh ? "Data is fresh" : "Data is stale"}</span>
        `;
        
    } catch (error) {
        console.error("Oracle data update error:", error);
    }
}

// ===== Update Mint Info =====
async function updateMintInfo() {
    if (!poipoiContract) return;
    
    try {
        const remaining = await poipoiContract.remainingMintableThisYear();
        const formatted = parseFloat(ethers.formatEther(remaining)).toLocaleString();
        document.getElementById("remainingMint").textContent = formatted + " POI";
        
    } catch (error) {
        console.error("Mint info update error:", error);
    }
}

// ===== Transfer Tokens =====
async function transferTokens() {
    if (!poipoiContract) {
        showToast("Contracts not initialized", "error");
        return;
    }
    
    const to = document.getElementById("transferTo").value.trim();
    const amount = document.getElementById("transferAmount").value;
    
    if (!ethers.isAddress(to)) {
        showToast("Invalid recipient address", "error");
        return;
    }
    
    if (!amount || parseFloat(amount) <= 0) {
        showToast("Invalid amount", "error");
        return;
    }
    
    try {
        showToast("Initiating transfer...", "info");
        
        const amountWei = ethers.parseEther(amount);
        const tx = await poipoiContract.transfer(to, amountWei);
        
        showToast("Transaction submitted. Waiting for confirmation...", "info");
        
        await tx.wait();
        
        showToast(`Successfully transferred ${amount} POI!`, "success");
        
        // Clear inputs
        document.getElementById("transferTo").value = "";
        document.getElementById("transferAmount").value = "";
        
        // Update balances
        await updateBalances();
        
    } catch (error) {
        console.error("Transfer error:", error);
        showToast("Transfer failed: " + (error.reason || error.message), "error");
    }
}

// ===== Mint Tokens =====
async function mintTokens() {
    if (!poipoiContract) {
        showToast("Contracts not initialized", "error");
        return;
    }
    
    const amount = document.getElementById("mintAmount").value;
    
    if (!amount || parseInt(amount) <= 0) {
        showToast("Invalid amount", "error");
        return;
    }
    
    try {
        showToast("Initiating mint...", "info");
        
        const tx = await poipoiContract.mint(parseInt(amount));
        
        showToast("Transaction submitted. Waiting for confirmation...", "info");
        
        await tx.wait();
        
        showToast(`Successfully minted ${amount} POI!`, "success");
        
        // Clear input
        document.getElementById("mintAmount").value = "";
        
        // Update data
        await updateAllData();
        await updateMintInfo();
        
    } catch (error) {
        console.error("Mint error:", error);
        showToast("Mint failed: " + (error.reason || error.message), "error");
    }
}

// ===== Update Oracle Value =====
async function updateOracleValue() {
    if (!oracleContract) {
        showToast("Contracts not initialized", "error");
        return;
    }
    
    const value = document.getElementById("newCommodityValue").value;
    
    if (!value || parseFloat(value) <= 0) {
        showToast("Invalid value", "error");
        return;
    }
    
    try {
        showToast("Updating oracle...", "info");
        
        const valueWei = ethers.parseEther(value);
        const tx = await oracleContract.updateCommodityValue(valueWei);
        
        showToast("Transaction submitted. Waiting for confirmation...", "info");
        
        await tx.wait();
        
        showToast(`Oracle updated to $${value}!`, "success");
        
        // Clear input
        document.getElementById("newCommodityValue").value = "";
        
        // Refresh oracle data
        await refreshOracleData();
        
    } catch (error) {
        console.error("Oracle update error:", error);
        showToast("Update failed: " + (error.reason || error.message), "error");
    }
}

// ===== Handle Account Changes =====
function handleAccountsChanged(accounts) {
    if (accounts.length === 0) {
        // User disconnected
        updateConnectionStatus(false);
        userAddress = null;
        signer = null;
    } else if (accounts[0] !== userAddress) {
        // User switched accounts
        userAddress = accounts[0];
        connectWallet();
    }
}

// ===== Utility Functions =====
function truncateAddress(address) {
    if (!address) return "";
    return address.slice(0, 6) + "..." + address.slice(-4);
}

function showToast(message, type = "info") {
    const toast = document.getElementById("toast");
    toast.textContent = message;
    toast.className = "toast show " + type;
    
    setTimeout(() => {
        toast.classList.remove("show");
    }, 4000);
}

// ===== Export for debugging =====
window.poipoiApp = {
    getProvider: () => provider,
    getSigner: () => signer,
    getContracts: () => ({ poipoi: poipoiContract, oracle: oracleContract }),
    getDeployment: () => deployment
};

console.log("✅ POIPOI dApp loaded. Use window.poipoiApp for debugging.");

