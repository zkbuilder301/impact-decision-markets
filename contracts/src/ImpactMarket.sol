// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "./ConditionalToken.sol";
import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";

/**
 * @title ImpactMarket
 * @notice Market for trading conditional asset prices based on Fed rate decisions
 * @dev Uses a simplified AMM with constant product formula
 */
contract ImpactMarket is Ownable, ReentrancyGuard {
    
    // ============ Structs ============
    
    struct Market {
        bytes32 conditionId;
        string description; // e.g., "Fed Rate Decision Jan 2026"
        uint256[] outcomeReserves; // Liquidity reserves per outcome
        uint256 totalLiquidity;
        uint256 createdAt;
        uint256 resolutionTime;
        bool isResolved;
        bool isActive;
    }
    
    struct Scenario {
        string name; // e.g., "75bp Cut"
        string description;
        uint256 tokenId;
    }
    
    // ============ State ============
    
    ConditionalToken public immutable conditionalToken;
    
    /// @notice All created markets
    mapping(bytes32 => Market) public markets;
    
    /// @notice Scenario details per market
    mapping(bytes32 => Scenario[]) public scenarios;
    
    /// @notice List of all market IDs
    bytes32[] public marketIds;
    
    /// @notice Fee in basis points (e.g., 30 = 0.3%)
    uint256 public tradingFee = 30;
    
    /// @notice Minimum trade size
    uint256 public constant MIN_TRADE = 0.001 ether;
    
    // ============ Events ============
    
    event MarketCreated(
        bytes32 indexed marketId,
        string description,
        string[] scenarioNames,
        uint256 resolutionTime
    );
    
    event LiquidityAdded(
        bytes32 indexed marketId,
        address indexed provider,
        uint256 amount
    );
    
    event TokensBought(
        bytes32 indexed marketId,
        address indexed buyer,
        uint256 outcomeIndex,
        uint256 cost,
        uint256 tokensReceived
    );
    
    event TokensSold(
        bytes32 indexed marketId,
        address indexed seller,
        uint256 outcomeIndex,
        uint256 tokensReturned,
        uint256 payout
    );
    
    event MarketResolved(
        bytes32 indexed marketId,
        uint256 winningOutcome
    );
    
    // ============ Errors ============
    
    error MarketNotFound();
    error MarketNotActive();
    error MarketAlreadyResolved();
    error InvalidOutcome();
    error InsufficientPayment();
    error TradeTooSmall();
    error InsufficientLiquidity();
    error ResolutionTimeNotReached();
    
    // ============ Constructor ============
    
    constructor(address _conditionalToken) Ownable(msg.sender) {
        conditionalToken = ConditionalToken(payable(_conditionalToken));
    }
    
    // ============ Market Creation ============
    
    /**
     * @notice Create a new impact market for Fed rate scenarios
     * @param marketId Unique identifier for the market
     * @param description Description of the market
     * @param scenarioNames Names for each outcome (e.g., ["75bp Cut", "50bp Cut", ...])
     * @param scenarioDescriptions Descriptions for each outcome
     * @param resolutionTime Timestamp when the market can be resolved
     */
    function createMarket(
        bytes32 marketId,
        string calldata description,
        string[] calldata scenarioNames,
        string[] calldata scenarioDescriptions,
        uint256 resolutionTime
    ) external payable {
        require(scenarioNames.length == scenarioDescriptions.length, "Mismatched arrays");
        require(scenarioNames.length >= 2, "Need at least 2 scenarios");
        require(msg.value >= 0.01 ether, "Need initial liquidity");
        
        // Create condition in ConditionalToken
        uint256[] memory tokenIds = conditionalToken.createCondition(
            marketId,
            address(this),
            scenarioNames.length
        );
        
        // Initialize outcome reserves equally
        uint256[] memory reserves = new uint256[](scenarioNames.length);
        uint256 initialReserve = msg.value / scenarioNames.length;
        
        for (uint256 i = 0; i < scenarioNames.length; i++) {
            reserves[i] = initialReserve;
            scenarios[marketId].push(Scenario({
                name: scenarioNames[i],
                description: scenarioDescriptions[i],
                tokenId: tokenIds[i]
            }));
        }
        
        markets[marketId] = Market({
            conditionId: marketId,
            description: description,
            outcomeReserves: reserves,
            totalLiquidity: msg.value,
            createdAt: block.timestamp,
            resolutionTime: resolutionTime,
            isResolved: false,
            isActive: true
        });
        
        marketIds.push(marketId);
        
        emit MarketCreated(marketId, description, scenarioNames, resolutionTime);
    }
    
    // ============ Trading Functions ============
    
    /**
     * @notice Buy outcome tokens for a specific scenario
     * @param marketId The market to trade in
     * @param outcomeIndex Which scenario to buy tokens for
     * @param minTokens Minimum tokens to receive (slippage protection)
     */
    function buyOutcomeTokens(
        bytes32 marketId,
        uint256 outcomeIndex,
        uint256 minTokens
    ) external payable nonReentrant {
        Market storage market = markets[marketId];
        if (!market.isActive) revert MarketNotActive();
        if (market.isResolved) revert MarketAlreadyResolved();
        if (outcomeIndex >= market.outcomeReserves.length) revert InvalidOutcome();
        if (msg.value < MIN_TRADE) revert TradeTooSmall();
        
        // Calculate fee
        uint256 fee = (msg.value * tradingFee) / 10000;
        uint256 amountAfterFee = msg.value - fee;
        
        // Calculate tokens to receive using constant product formula
        // x * y = k, where x is reserve of outcome, y is other reserves
        uint256 currentReserve = market.outcomeReserves[outcomeIndex];
        uint256 tokensOut = (currentReserve * amountAfterFee) / (currentReserve + amountAfterFee);
        
        require(tokensOut >= minTokens, "Slippage exceeded");
        
        // Update reserves
        market.outcomeReserves[outcomeIndex] = currentReserve - tokensOut;
        market.totalLiquidity += amountAfterFee;
        
        // Mint tokens to buyer through conditional token
        uint256 tokenId = scenarios[marketId][outcomeIndex].tokenId;
        
        // For simplicity, we mint directly (market is authorized)
        conditionalToken.mintCompleteSet{value: tokensOut}(marketId, msg.sender, tokensOut);
        
        emit TokensBought(marketId, msg.sender, outcomeIndex, msg.value, tokensOut);
    }
    
    /**
     * @notice Sell outcome tokens back to the market
     * @param marketId The market to trade in
     * @param outcomeIndex Which scenario tokens to sell
     * @param tokenAmount Amount of tokens to sell
     * @param minPayout Minimum ETH to receive (slippage protection)
     */
    function sellOutcomeTokens(
        bytes32 marketId,
        uint256 outcomeIndex,
        uint256 tokenAmount,
        uint256 minPayout
    ) external nonReentrant {
        Market storage market = markets[marketId];
        if (!market.isActive) revert MarketNotActive();
        if (market.isResolved) revert MarketAlreadyResolved();
        if (outcomeIndex >= market.outcomeReserves.length) revert InvalidOutcome();
        if (tokenAmount == 0) revert TradeTooSmall();
        
        // Get token ID for this outcome
        uint256 tokenId = scenarios[marketId][outcomeIndex].tokenId;
        
        // Check user has tokens
        require(conditionalToken.balanceOf(msg.sender, tokenId) >= tokenAmount, "Insufficient tokens");
        
        // Calculate payout using constant product formula (inverse of buy)
        uint256 currentReserve = market.outcomeReserves[outcomeIndex];
        uint256 payout = (market.totalLiquidity * tokenAmount) / (currentReserve + tokenAmount);
        
        // Apply fee
        uint256 fee = (payout * tradingFee) / 10000;
        uint256 payoutAfterFee = payout - fee;
        
        require(payoutAfterFee >= minPayout, "Slippage exceeded");
        require(payoutAfterFee <= address(this).balance, "Insufficient liquidity");
        
        // Update reserves
        market.outcomeReserves[outcomeIndex] = currentReserve + tokenAmount;
        market.totalLiquidity -= payout;
        
        // Burn tokens from seller (requires approval)
        // For now, transfer tokens to this contract (simple approach)
        conditionalToken.safeTransferFrom(msg.sender, address(this), tokenId, tokenAmount, "");
        
        // Send payout
        (bool success, ) = payable(msg.sender).call{value: payoutAfterFee}("");
        require(success, "Transfer failed");
        
        emit TokensSold(marketId, msg.sender, outcomeIndex, tokenAmount, payoutAfterFee);
    }
    
    /**
     * @notice Get token IDs for a market's outcomes
     * @param marketId The market to query
     * @return tokenIds Array of token IDs for each outcome
     */
    function getTokenIds(bytes32 marketId) external view returns (uint256[] memory tokenIds) {
        Scenario[] storage marketScenarios = scenarios[marketId];
        tokenIds = new uint256[](marketScenarios.length);
        for (uint256 i = 0; i < marketScenarios.length; i++) {
            tokenIds[i] = marketScenarios[i].tokenId;
        }
    }
    
    /**
     * @notice Get the current price for an outcome in a market
     * @param marketId The market to query
     * @param outcomeIndex The outcome to price
     * @return price Price in wei per token (scaled by 1e18)
     */
    function getOutcomePrice(
        bytes32 marketId,
        uint256 outcomeIndex
    ) external view returns (uint256 price) {
        Market storage market = markets[marketId];
        if (outcomeIndex >= market.outcomeReserves.length) revert InvalidOutcome();
        
        uint256 totalReserves = 0;
        for (uint256 i = 0; i < market.outcomeReserves.length; i++) {
            totalReserves += market.outcomeReserves[i];
        }
        
        // Price is proportional to probability (inverse of reserve ratio)
        // Higher reserve = lower price
        if (totalReserves == 0) return 0;
        
        uint256 outcomeReserve = market.outcomeReserves[outcomeIndex];
        // Probability = 1 - (outcomeReserve / totalReserves)
        // But we want price, which is complementary
        price = ((totalReserves - outcomeReserve) * 1e18) / totalReserves;
    }
    
    /**
     * @notice Get all outcome prices for a market
     * @param marketId The market to query
     * @return prices Array of prices for each outcome
     */
    function getAllPrices(bytes32 marketId) external view returns (uint256[] memory prices) {
        Market storage market = markets[marketId];
        prices = new uint256[](market.outcomeReserves.length);
        
        uint256 totalReserves = 0;
        for (uint256 i = 0; i < market.outcomeReserves.length; i++) {
            totalReserves += market.outcomeReserves[i];
        }
        
        if (totalReserves == 0) return prices;
        
        for (uint256 i = 0; i < market.outcomeReserves.length; i++) {
            prices[i] = ((totalReserves - market.outcomeReserves[i]) * 1e18) / totalReserves;
        }
    }
    
    // ============ Resolution ============
    
    /**
     * @notice Resolve the market with a winning outcome
     * @param marketId The market to resolve
     * @param winningOutcome The winning scenario index
     */
    function resolveMarket(bytes32 marketId, uint256 winningOutcome) external onlyOwner {
        Market storage market = markets[marketId];
        if (!market.isActive) revert MarketNotActive();
        if (market.isResolved) revert MarketAlreadyResolved();
        if (block.timestamp < market.resolutionTime) revert ResolutionTimeNotReached();
        if (winningOutcome >= market.outcomeReserves.length) revert InvalidOutcome();
        
        market.isResolved = true;
        
        // Resolve in conditional token
        conditionalToken.resolveCondition(marketId, winningOutcome);
        
        emit MarketResolved(marketId, winningOutcome);
    }
    
    // ============ View Functions ============
    
    /**
     * @notice Get market details
     * @param marketId The market to query
     */
    function getMarket(bytes32 marketId) external view returns (
        string memory description,
        uint256[] memory outcomeReserves,
        uint256 totalLiquidity,
        uint256 resolutionTime,
        bool isResolved,
        bool isActive
    ) {
        Market storage market = markets[marketId];
        return (
            market.description,
            market.outcomeReserves,
            market.totalLiquidity,
            market.resolutionTime,
            market.isResolved,
            market.isActive
        );
    }
    
    /**
     * @notice Get scenarios for a market
     * @param marketId The market to query
     */
    function getScenarios(bytes32 marketId) external view returns (Scenario[] memory) {
        return scenarios[marketId];
    }
    
    /**
     * @notice Get number of markets
     */
    function getMarketCount() external view returns (uint256) {
        return marketIds.length;
    }
    
    /**
     * @notice Get all market IDs
     */
    function getAllMarketIds() external view returns (bytes32[] memory) {
        return marketIds;
    }
    
    // ============ Admin ============
    
    function setTradingFee(uint256 _fee) external onlyOwner {
        require(_fee <= 500, "Fee too high"); // Max 5%
        tradingFee = _fee;
    }
    
    function withdrawFees() external onlyOwner {
        uint256 balance = address(this).balance;
        (bool success, ) = owner().call{value: balance}("");
        require(success, "Transfer failed");
    }
    
    receive() external payable {}
}
