// SPDX-License-Identifier: GPL-3.0
pragma solidity ^0.8.20;

/**
 * @title Oracle
 * @dev Oracle contract for providing commodity price data to POIPOI stablecoin
 * @notice This oracle provides real-time commodity values for the stablecoin peg mechanism
 */
contract Oracle {
    // Commodity value in USD (scaled by 1e18 for precision)
    uint256 private commodityValue;
    
    // Owner address for access control
    address public owner;
    
    // Timestamp of last update
    uint256 public lastUpdated;
    
    // Minimum time between updates (prevents spam)
    uint256 public constant MIN_UPDATE_INTERVAL = 1 hours;
    
    // Events
    event CommodityValueUpdated(uint256 oldValue, uint256 newValue, uint256 timestamp);
    event OwnershipTransferred(address indexed previousOwner, address indexed newOwner);
    
    // Modifiers
    modifier onlyOwner() {
        require(msg.sender == owner, "Oracle: caller is not the owner");
        _;
    }
    
    /**
     * @dev Constructor sets the initial owner
     */
    constructor() {
        owner = msg.sender;
        // Initialize with a default commodity value (e.g., gold price per gram in USD * 1e18)
        // Default: ~$60 per gram of gold (60 * 1e18)
        commodityValue = 60 * 1e18;
        lastUpdated = block.timestamp;
    }
    
    /**
     * @dev Updates the commodity value
     * @param _commodityValue New commodity value (scaled by 1e18)
     */
    function updateCommodityValue(uint256 _commodityValue) external onlyOwner {
        require(_commodityValue > 0, "Oracle: value must be positive");
        
        uint256 oldValue = commodityValue;
        commodityValue = _commodityValue;
        lastUpdated = block.timestamp;
        
        emit CommodityValueUpdated(oldValue, _commodityValue, block.timestamp);
    }
    
    /**
     * @dev Returns the current commodity value
     * @return Current commodity value scaled by 1e18
     */
    function getCommodityValue() external view returns (uint256) {
        return commodityValue;
    }
    
    /**
     * @dev Returns the timestamp of the last update
     * @return Timestamp of last update
     */
    function getLastUpdated() external view returns (uint256) {
        return lastUpdated;
    }
    
    /**
     * @dev Checks if the oracle data is fresh (updated within last 24 hours)
     * @return True if data is fresh, false otherwise
     */
    function isDataFresh() external view returns (bool) {
        return (block.timestamp - lastUpdated) < 24 hours;
    }
    
    /**
     * @dev Transfers ownership to a new address
     * @param newOwner Address of the new owner
     */
    function transferOwnership(address newOwner) external onlyOwner {
        require(newOwner != address(0), "Oracle: new owner is zero address");
        
        address oldOwner = owner;
        owner = newOwner;
        
        emit OwnershipTransferred(oldOwner, newOwner);
    }
}

