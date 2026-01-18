// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "@openzeppelin/contracts/token/ERC1155/ERC1155.sol";
import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";

/**
 * @title ConditionalToken
 * @notice ERC1155 tokens representing conditional outcomes
 * @dev Each condition creates multiple token IDs (one per outcome)
 */
contract ConditionalToken is ERC1155, Ownable, ReentrancyGuard {
    
    // ============ Structs ============
    
    struct Condition {
        bytes32 conditionId;
        address oracle;
        uint256 outcomeCount;
        uint256 resolvedOutcome; // 0 = unresolved, 1-n = resolved outcome
        bool isResolved;
        uint256 totalCollateral;
    }
    
    // ============ State ============
    
    /// @notice Mapping from conditionId to Condition
    mapping(bytes32 => Condition) public conditions;
    
    /// @notice Mapping from conditionId to outcome index to tokenId
    mapping(bytes32 => mapping(uint256 => uint256)) public outcomeTokenIds;
    
    /// @notice Mapping from tokenId to conditionId
    mapping(uint256 => bytes32) public tokenIdToCondition;
    
    /// @notice Mapping from tokenId to outcome index
    mapping(uint256 => uint256) public tokenIdToOutcome;
    
    /// @notice Next token ID counter
    uint256 private _nextTokenId = 1;
    
    /// @notice Authorized market contracts
    mapping(address => bool) public authorizedMarkets;
    
    // ============ Events ============
    
    event ConditionCreated(
        bytes32 indexed conditionId,
        address indexed oracle,
        uint256 outcomeCount,
        uint256[] tokenIds
    );
    
    event ConditionResolved(
        bytes32 indexed conditionId,
        uint256 winningOutcome
    );
    
    event TokensMinted(
        bytes32 indexed conditionId,
        address indexed to,
        uint256[] amounts,
        uint256 collateral
    );
    
    event TokensRedeemed(
        bytes32 indexed conditionId,
        address indexed redeemer,
        uint256 amount,
        uint256 payout
    );
    
    event MarketAuthorized(address indexed market, bool authorized);
    
    // ============ Errors ============
    
    error ConditionAlreadyExists();
    error ConditionNotFound();
    error ConditionNotResolved();
    error ConditionAlreadyResolved();
    error InvalidOutcome();
    error Unauthorized();
    error InsufficientCollateral();
    
    // ============ Constructor ============
    
    constructor() ERC1155("") Ownable(msg.sender) {}
    
    // ============ Admin Functions ============
    
    /**
     * @notice Authorize a market contract to mint/burn tokens
     * @param market Address of the market contract
     * @param authorized Whether to authorize or revoke
     */
    function setMarketAuthorization(address market, bool authorized) external onlyOwner {
        authorizedMarkets[market] = authorized;
        emit MarketAuthorized(market, authorized);
    }
    
    // ============ Condition Management ============
    
    /**
     * @notice Create a new condition with multiple outcomes
     * @param conditionId Unique identifier for the condition
     * @param oracle Address authorized to resolve the condition
     * @param outcomeCount Number of possible outcomes (e.g., 5 for Fed scenarios)
     * @return tokenIds Array of token IDs for each outcome
     */
    function createCondition(
        bytes32 conditionId,
        address oracle,
        uint256 outcomeCount
    ) external returns (uint256[] memory tokenIds) {
        if (!authorizedMarkets[msg.sender] && msg.sender != owner()) revert Unauthorized();
        if (conditions[conditionId].outcomeCount > 0) revert ConditionAlreadyExists();
        if (outcomeCount == 0 || outcomeCount > 10) revert InvalidOutcome();
        
        tokenIds = new uint256[](outcomeCount);
        
        for (uint256 i = 0; i < outcomeCount; i++) {
            uint256 tokenId = _nextTokenId++;
            tokenIds[i] = tokenId;
            outcomeTokenIds[conditionId][i] = tokenId;
            tokenIdToCondition[tokenId] = conditionId;
            tokenIdToOutcome[tokenId] = i;
        }
        
        conditions[conditionId] = Condition({
            conditionId: conditionId,
            oracle: oracle,
            outcomeCount: outcomeCount,
            resolvedOutcome: 0,
            isResolved: false,
            totalCollateral: 0
        });
        
        emit ConditionCreated(conditionId, oracle, outcomeCount, tokenIds);
    }
    
    /**
     * @notice Resolve a condition with the winning outcome
     * @param conditionId The condition to resolve
     * @param winningOutcome The winning outcome index (0-indexed)
     */
    function resolveCondition(bytes32 conditionId, uint256 winningOutcome) external {
        Condition storage condition = conditions[conditionId];
        if (condition.outcomeCount == 0) revert ConditionNotFound();
        if (condition.isResolved) revert ConditionAlreadyResolved();
        if (msg.sender != condition.oracle && msg.sender != owner()) revert Unauthorized();
        if (winningOutcome >= condition.outcomeCount) revert InvalidOutcome();
        
        condition.isResolved = true;
        condition.resolvedOutcome = winningOutcome + 1; // +1 so 0 means unresolved
        
        emit ConditionResolved(conditionId, winningOutcome);
    }
    
    // ============ Token Operations ============
    
    /**
     * @notice Mint complete sets of outcome tokens
     * @param conditionId The condition to mint tokens for
     * @param to Address to receive the tokens
     * @param amount Amount of each outcome token to mint
     */
    function mintCompleteSet(
        bytes32 conditionId,
        address to,
        uint256 amount
    ) external payable nonReentrant {
        if (!authorizedMarkets[msg.sender]) revert Unauthorized();
        
        Condition storage condition = conditions[conditionId];
        if (condition.outcomeCount == 0) revert ConditionNotFound();
        if (condition.isResolved) revert ConditionAlreadyResolved();
        
        // Each complete set costs 1 ETH (or collateral unit)
        if (msg.value < amount) revert InsufficientCollateral();
        
        condition.totalCollateral += msg.value;
        
        uint256[] memory amounts = new uint256[](condition.outcomeCount);
        uint256[] memory ids = new uint256[](condition.outcomeCount);
        
        for (uint256 i = 0; i < condition.outcomeCount; i++) {
            ids[i] = outcomeTokenIds[conditionId][i];
            amounts[i] = amount;
        }
        
        _mintBatch(to, ids, amounts, "");
        
        emit TokensMinted(conditionId, to, amounts, msg.value);
    }
    
    /**
     * @notice Redeem winning tokens after condition is resolved
     * @param conditionId The resolved condition
     * @param amount Amount of winning tokens to redeem
     */
    function redeemWinning(bytes32 conditionId, uint256 amount) external nonReentrant {
        Condition storage condition = conditions[conditionId];
        if (!condition.isResolved) revert ConditionNotResolved();
        
        uint256 winningOutcome = condition.resolvedOutcome - 1;
        uint256 winningTokenId = outcomeTokenIds[conditionId][winningOutcome];
        
        uint256 balance = balanceOf(msg.sender, winningTokenId);
        if (balance < amount) revert InsufficientCollateral();
        
        // Burn the tokens
        _burn(msg.sender, winningTokenId, amount);
        
        // Calculate payout (1:1 for winning tokens)
        uint256 payout = amount;
        
        // Transfer payout
        (bool success, ) = payable(msg.sender).call{value: payout}("");
        require(success, "Transfer failed");
        
        emit TokensRedeemed(conditionId, msg.sender, amount, payout);
    }
    
    // ============ View Functions ============
    
    /**
     * @notice Get all token IDs for a condition
     * @param conditionId The condition to query
     * @return tokenIds Array of token IDs
     */
    function getConditionTokenIds(bytes32 conditionId) external view returns (uint256[] memory tokenIds) {
        Condition storage condition = conditions[conditionId];
        tokenIds = new uint256[](condition.outcomeCount);
        for (uint256 i = 0; i < condition.outcomeCount; i++) {
            tokenIds[i] = outcomeTokenIds[conditionId][i];
        }
    }
    
    /**
     * @notice Check if a condition is resolved
     * @param conditionId The condition to check
     * @return Whether the condition is resolved
     */
    function isConditionResolved(bytes32 conditionId) external view returns (bool) {
        return conditions[conditionId].isResolved;
    }
    
    /**
     * @notice Get the winning outcome for a resolved condition
     * @param conditionId The condition to query
     * @return The winning outcome index
     */
    function getWinningOutcome(bytes32 conditionId) external view returns (uint256) {
        Condition storage condition = conditions[conditionId];
        if (!condition.isResolved) revert ConditionNotResolved();
        return condition.resolvedOutcome - 1;
    }
    
    // ============ Required Overrides ============
    
    function uri(uint256 tokenId) public pure override returns (string memory) {
        return string(abi.encodePacked("https://impactdex.io/api/token/", _toString(tokenId)));
    }
    
    function _toString(uint256 value) internal pure returns (string memory) {
        if (value == 0) return "0";
        uint256 temp = value;
        uint256 digits;
        while (temp != 0) {
            digits++;
            temp /= 10;
        }
        bytes memory buffer = new bytes(digits);
        while (value != 0) {
            digits -= 1;
            buffer[digits] = bytes1(uint8(48 + uint256(value % 10)));
            value /= 10;
        }
        return string(buffer);
    }
    
    // Allow receiving ETH
    receive() external payable {}
}
