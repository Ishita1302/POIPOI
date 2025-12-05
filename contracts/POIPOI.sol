// SPDX-License-Identifier: GPL-3.0
pragma solidity ^0.8.20;

/**
 * @title IOracle
 * @dev Interface for the Oracle contract
 */
interface IOracle {
    function getCommodityValue() external view returns (uint256);
    function isDataFresh() external view returns (bool);
}

/**
 * @title POIPOI
 * @dev A commodity-backed stablecoin on Rootstock
 * @notice POIPOI is pegged to real-world commodities like gold and agricultural products
 */
contract POIPOI {
    // Token metadata
    string public name = "POIPOI";
    string public symbol = "POI";
    uint8 public decimals = 18;
    
    // Token supply
    uint256 public totalSupply;
    
    // Owner address
    address public owner;
    
    // Oracle reference
    IOracle public oracle;
    
    // Yearly minting cap (in tokens with decimals)
    uint256 public yearlyCap;
    uint256 public mintedThisYear;
    uint256 public currentYear;
    
    // Balances and allowances
    mapping(address => uint256) public balances;
    mapping(address => mapping(address => uint256)) public allowances;
    
    // Events (ERC20 standard)
    event Transfer(address indexed from, address indexed to, uint256 value);
    event Approval(address indexed owner, address indexed spender, uint256 value);
    event Minted(address indexed to, uint256 amount);
    event Burned(address indexed from, uint256 amount);
    event OracleUpdated(address indexed oldOracle, address indexed newOracle);
    event YearlyCapUpdated(uint256 oldCap, uint256 newCap);
    
    // Modifiers
    modifier onlyOwner() {
        require(msg.sender == owner, "POIPOI: caller is not the owner");
        _;
    }
    
    /**
     * @dev Constructor initializes the POIPOI token
     * @param _yearlyCap Maximum tokens that can be minted per year (without decimals)
     * @param _oracleAddress Address of the Oracle contract
     */
    constructor(uint256 _yearlyCap, address _oracleAddress) {
        require(_oracleAddress != address(0), "POIPOI: oracle address cannot be zero");
        
        owner = msg.sender;
        yearlyCap = _yearlyCap * 10 ** uint256(decimals);
        currentYear = block.timestamp / 365 days;
        oracle = IOracle(_oracleAddress);
        
        // Initial supply: 12,121 POI tokens based on initial commodity backing
        uint256 initialSupply = 12_121 * (10 ** uint256(decimals));
        totalSupply = initialSupply;
        balances[owner] = initialSupply;
        
        emit Transfer(address(0), owner, initialSupply);
    }
    
    /**
     * @dev Returns the balance of an account
     * @param account Address to query
     * @return Balance of the account
     */
    function balanceOf(address account) external view returns (uint256) {
        return balances[account];
    }
    
    /**
     * @dev Transfers tokens to a recipient
     * @param to Recipient address
     * @param amount Amount to transfer
     * @return True if successful
     */
    function transfer(address to, uint256 amount) external returns (bool) {
        require(to != address(0), "POIPOI: transfer to zero address");
        require(balances[msg.sender] >= amount, "POIPOI: insufficient balance");
        
        balances[msg.sender] -= amount;
        balances[to] += amount;
        
        emit Transfer(msg.sender, to, amount);
        return true;
    }
    
    /**
     * @dev Approves a spender to transfer tokens
     * @param spender Address to approve
     * @param amount Amount to approve
     * @return True if successful
     */
    function approve(address spender, uint256 amount) external returns (bool) {
        require(spender != address(0), "POIPOI: approve to zero address");
        
        allowances[msg.sender][spender] = amount;
        
        emit Approval(msg.sender, spender, amount);
        return true;
    }
    
    /**
     * @dev Returns the allowance for a spender
     * @param _owner Owner address
     * @param spender Spender address
     * @return Allowance amount
     */
    function allowance(address _owner, address spender) external view returns (uint256) {
        return allowances[_owner][spender];
    }
    
    /**
     * @dev Transfers tokens from one address to another
     * @param from Sender address
     * @param to Recipient address
     * @param amount Amount to transfer
     * @return True if successful
     */
    function transferFrom(address from, address to, uint256 amount) external returns (bool) {
        require(from != address(0), "POIPOI: transfer from zero address");
        require(to != address(0), "POIPOI: transfer to zero address");
        require(balances[from] >= amount, "POIPOI: insufficient balance");
        require(allowances[from][msg.sender] >= amount, "POIPOI: insufficient allowance");
        
        balances[from] -= amount;
        balances[to] += amount;
        allowances[from][msg.sender] -= amount;
        
        emit Transfer(from, to, amount);
        return true;
    }
    
    /**
     * @dev Mints new tokens based on commodity backing
     * @param amount Amount to mint (without decimals)
     */
    function mint(uint256 amount) external onlyOwner {
        require(amount > 0, "POIPOI: amount must be positive");
        
        // Check for year rollover
        uint256 newYear = block.timestamp / 365 days;
        if (newYear > currentYear) {
            currentYear = newYear;
            mintedThisYear = 0;
        }
        
        // Get commodity value from oracle
        uint256 commodityValue = oracle.getCommodityValue();
        require(commodityValue > 0, "POIPOI: commodity value must be positive");
        
        // Ensure oracle data is fresh
        require(oracle.isDataFresh(), "POIPOI: oracle data is stale");
        
        // Calculate allowed minting based on commodity value
        // Higher commodity value = more tokens can be minted
        uint256 allowedMinting = (commodityValue / 1e18) * 10 ** uint256(decimals);
        
        uint256 mintAmount = amount * 10 ** uint256(decimals);
        
        require(mintedThisYear + mintAmount <= yearlyCap, "POIPOI: yearly cap exceeded");
        require(mintedThisYear + mintAmount <= allowedMinting, "POIPOI: exceeds commodity backing");
        
        totalSupply += mintAmount;
        balances[owner] += mintAmount;
        mintedThisYear += mintAmount;
        
        emit Minted(owner, mintAmount);
        emit Transfer(address(0), owner, mintAmount);
    }
    
    /**
     * @dev Burns tokens from the caller's balance
     * @param amount Amount to burn (with decimals)
     */
    function burn(uint256 amount) external {
        require(balances[msg.sender] >= amount, "POIPOI: insufficient balance to burn");
        
        balances[msg.sender] -= amount;
        totalSupply -= amount;
        
        emit Burned(msg.sender, amount);
        emit Transfer(msg.sender, address(0), amount);
    }
    
    /**
     * @dev Updates the oracle address
     * @param newOracle New oracle contract address
     */
    function updateOracle(address newOracle) external onlyOwner {
        require(newOracle != address(0), "POIPOI: oracle cannot be zero address");
        
        address oldOracle = address(oracle);
        oracle = IOracle(newOracle);
        
        emit OracleUpdated(oldOracle, newOracle);
    }
    
    /**
     * @dev Updates the yearly cap
     * @param newCap New yearly cap (without decimals)
     */
    function updateYearlyCap(uint256 newCap) external onlyOwner {
        uint256 oldCap = yearlyCap;
        yearlyCap = newCap * 10 ** uint256(decimals);
        
        emit YearlyCapUpdated(oldCap, yearlyCap);
    }
    
    /**
     * @dev Transfers ownership to a new address
     * @param newOwner Address of the new owner
     */
    function transferOwnership(address newOwner) external onlyOwner {
        require(newOwner != address(0), "POIPOI: new owner cannot be zero address");
        owner = newOwner;
    }
    
    /**
     * @dev Returns remaining mintable tokens this year
     * @return Amount of tokens that can still be minted this year
     */
    function remainingMintableThisYear() external view returns (uint256) {
        return yearlyCap > mintedThisYear ? yearlyCap - mintedThisYear : 0;
    }
}

