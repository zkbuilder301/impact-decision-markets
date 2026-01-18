// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "./ConditionalToken.sol";
import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";

/**
 * @title DecisionMarket
 * @notice Futarchy-style governance market with PASS/FAIL tokens
 * @dev Proposal passes if PASS tokens trade higher than FAIL at deadline
 */
contract DecisionMarket is Ownable, ReentrancyGuard {
    
    // ============ Structs ============
    
    struct Proposal {
        bytes32 proposalId;
        string title;
        string description;
        string category;
        uint256 passTokenId;
        uint256 failTokenId;
        uint256 passReserve;
        uint256 failReserve;
        uint256 totalCollateral;
        uint256 createdAt;
        uint256 votingDeadline;
        bool isResolved;
        bool passed; // Final outcome
    }
    
    // ============ State ============
    
    ConditionalToken public immutable conditionalToken;
    
    /// @notice All proposals
    mapping(bytes32 => Proposal) public proposals;
    
    /// @notice List of all proposal IDs
    bytes32[] public proposalIds;
    
    /// @notice Trading fee in basis points (30 = 0.3%)
    uint256 public tradingFee = 30;
    
    /// @notice Minimum collateral for minting
    uint256 public constant MIN_COLLATERAL = 0.001 ether;
    
    // ============ Events ============
    
    event ProposalCreated(
        bytes32 indexed proposalId,
        string title,
        string category,
        uint256 votingDeadline
    );
    
    event TokensPurchased(
        bytes32 indexed proposalId,
        address indexed buyer,
        bool isPass, // true = PASS, false = FAIL
        uint256 cost,
        uint256 tokensReceived
    );
    
    event TokensSold(
        bytes32 indexed proposalId,
        address indexed seller,
        bool isPass,
        uint256 tokenAmount,
        uint256 payout
    );
    
    event ProposalResolved(
        bytes32 indexed proposalId,
        bool passed,
        uint256 finalPassPrice,
        uint256 finalFailPrice
    );
    
    event CollateralRedeemed(
        bytes32 indexed proposalId,
        address indexed redeemer,
        uint256 amount
    );
    
    // ============ Errors ============
    
    error ProposalNotFound();
    error ProposalAlreadyResolved();
    error VotingNotEnded();
    error InsufficientPayment();
    error InsufficientBalance();
    
    // ============ Constructor ============
    
    constructor(address _conditionalToken) Ownable(msg.sender) {
        conditionalToken = ConditionalToken(payable(_conditionalToken));
    }
    
    // ============ Proposal Management ============
    
    /**
     * @notice Create a new governance proposal with PASS/FAIL tokens
     * @param proposalId Unique identifier
     * @param title Proposal title
     * @param description Proposal description
     * @param category Category (e.g., "Treasury", "Protocol", "Partnership")
     * @param votingDuration Duration in seconds until voting ends
     */
    function createProposal(
        bytes32 proposalId,
        string calldata title,
        string calldata description,
        string calldata category,
        uint256 votingDuration
    ) external payable {
        require(proposals[proposalId].createdAt == 0, "Proposal exists");
        require(votingDuration >= 1 hours, "Duration too short");
        require(msg.value >= 0.01 ether, "Need initial liquidity");
        
        // Create condition with 2 outcomes (PASS = 0, FAIL = 1)
        uint256[] memory tokenIds = conditionalToken.createCondition(
            proposalId,
            address(this),
            2
        );
        
        uint256 halfLiquidity = msg.value / 2;
        
        proposals[proposalId] = Proposal({
            proposalId: proposalId,
            title: title,
            description: description,
            category: category,
            passTokenId: tokenIds[0],
            failTokenId: tokenIds[1],
            passReserve: halfLiquidity,
            failReserve: halfLiquidity,
            totalCollateral: msg.value,
            createdAt: block.timestamp,
            votingDeadline: block.timestamp + votingDuration,
            isResolved: false,
            passed: false
        });
        
        proposalIds.push(proposalId);
        
        emit ProposalCreated(proposalId, title, category, block.timestamp + votingDuration);
    }
    
    // ============ Trading ============
    
    /**
     * @notice Buy PASS or FAIL tokens
     * @param proposalId The proposal to trade
     * @param buyPass True to buy PASS, false to buy FAIL
     * @param minTokens Minimum tokens to receive (slippage protection)
     */
    function buyTokens(
        bytes32 proposalId,
        bool buyPass,
        uint256 minTokens
    ) external payable nonReentrant {
        Proposal storage proposal = proposals[proposalId];
        if (proposal.createdAt == 0) revert ProposalNotFound();
        if (proposal.isResolved) revert ProposalAlreadyResolved();
        if (msg.value < MIN_COLLATERAL) revert InsufficientPayment();
        
        // Calculate fee
        uint256 fee = (msg.value * tradingFee) / 10000;
        uint256 amountAfterFee = msg.value - fee;
        
        // Get the appropriate reserve
        uint256 reserve = buyPass ? proposal.passReserve : proposal.failReserve;
        
        // Calculate tokens using constant product formula
        uint256 tokensOut = (reserve * amountAfterFee) / (reserve + amountAfterFee);
        require(tokensOut >= minTokens, "Slippage exceeded");
        
        // Update reserves
        if (buyPass) {
            proposal.passReserve = reserve - tokensOut;
        } else {
            proposal.failReserve = reserve - tokensOut;
        }
        proposal.totalCollateral += amountAfterFee;
        
        // Mint tokens - for simplicity, transfer ETH as collateral backing
        conditionalToken.mintCompleteSet{value: tokensOut}(proposalId, msg.sender, tokensOut);
        
        emit TokensPurchased(proposalId, msg.sender, buyPass, msg.value, tokensOut);
    }
    
    /**
     * @notice Sell PASS or FAIL tokens back to the market
     * @param proposalId The proposal to trade
     * @param sellPass True to sell PASS, false to sell FAIL
     * @param tokenAmount Amount of tokens to sell
     * @param minPayout Minimum ETH to receive (slippage protection)
     */
    function sellTokens(
        bytes32 proposalId,
        bool sellPass,
        uint256 tokenAmount,
        uint256 minPayout
    ) external nonReentrant {
        Proposal storage proposal = proposals[proposalId];
        if (proposal.createdAt == 0) revert ProposalNotFound();
        if (proposal.isResolved) revert ProposalAlreadyResolved();
        if (tokenAmount == 0) revert InsufficientBalance();
        
        // Get the appropriate token ID and reserve
        uint256 tokenId = sellPass ? proposal.passTokenId : proposal.failTokenId;
        uint256 reserve = sellPass ? proposal.passReserve : proposal.failReserve;
        
        // Check user has tokens
        require(conditionalToken.balanceOf(msg.sender, tokenId) >= tokenAmount, "Insufficient tokens");
        
        // Calculate payout using constant product formula (inverse of buy)
        uint256 payout = (proposal.totalCollateral * tokenAmount) / (reserve + tokenAmount);
        
        // Apply fee
        uint256 fee = (payout * tradingFee) / 10000;
        uint256 payoutAfterFee = payout - fee;
        
        require(payoutAfterFee >= minPayout, "Slippage exceeded");
        require(payoutAfterFee <= address(this).balance, "Insufficient liquidity");
        
        // Update reserves
        if (sellPass) {
            proposal.passReserve = reserve + tokenAmount;
        } else {
            proposal.failReserve = reserve + tokenAmount;
        }
        proposal.totalCollateral -= payout;
        
        // Transfer tokens to this contract
        conditionalToken.safeTransferFrom(msg.sender, address(this), tokenId, tokenAmount, "");
        
        // Send payout
        (bool success, ) = payable(msg.sender).call{value: payoutAfterFee}("");
        require(success, "Transfer failed");
        
        emit TokensSold(proposalId, msg.sender, sellPass, tokenAmount, payoutAfterFee);
    }
    
    /**
     * @notice Get current prices for PASS and FAIL tokens
     * @param proposalId The proposal to query
     * @return passPrice Price of PASS token (scaled by 1e18, represents probability)
     * @return failPrice Price of FAIL token (scaled by 1e18)
     */
    function getPrices(bytes32 proposalId) external view returns (
        uint256 passPrice,
        uint256 failPrice
    ) {
        Proposal storage proposal = proposals[proposalId];
        uint256 total = proposal.passReserve + proposal.failReserve;
        
        if (total == 0) return (0.5e18, 0.5e18);
        
        // Lower reserve = higher price (more demand)
        // passPrice = failReserve / total (inverse relationship)
        passPrice = (proposal.failReserve * 1e18) / total;
        failPrice = (proposal.passReserve * 1e18) / total;
    }
    
    // ============ Resolution ============
    
    /**
     * @notice Resolve the proposal based on final token prices
     * @param proposalId The proposal to resolve
     */
    function resolveProposal(bytes32 proposalId) external {
        Proposal storage proposal = proposals[proposalId];
        if (proposal.createdAt == 0) revert ProposalNotFound();
        if (proposal.isResolved) revert ProposalAlreadyResolved();
        if (block.timestamp < proposal.votingDeadline) revert VotingNotEnded();
        
        // Calculate final prices
        uint256 total = proposal.passReserve + proposal.failReserve;
        uint256 passPrice = total > 0 ? (proposal.failReserve * 1e18) / total : 0.5e18;
        uint256 failPrice = total > 0 ? (proposal.passReserve * 1e18) / total : 0.5e18;
        
        // Proposal passes if PASS price > FAIL price
        bool passed = passPrice > failPrice;
        
        proposal.isResolved = true;
        proposal.passed = passed;
        
        // Resolve condition - winning outcome is 0 (PASS) or 1 (FAIL)
        uint256 winningOutcome = passed ? 0 : 1;
        conditionalToken.resolveCondition(proposalId, winningOutcome);
        
        emit ProposalResolved(proposalId, passed, passPrice, failPrice);
    }
    
    // ============ View Functions ============
    
    /**
     * @notice Get proposal details
     */
    function getProposal(bytes32 proposalId) external view returns (
        string memory title,
        string memory description,
        string memory category,
        uint256 passReserve,
        uint256 failReserve,
        uint256 votingDeadline,
        bool isResolved,
        bool passed
    ) {
        Proposal storage p = proposals[proposalId];
        return (
            p.title,
            p.description,
            p.category,
            p.passReserve,
            p.failReserve,
            p.votingDeadline,
            p.isResolved,
            p.passed
        );
    }
    
    /**
     * @notice Get token IDs for a proposal
     */
    function getTokenIds(bytes32 proposalId) external view returns (
        uint256 passTokenId,
        uint256 failTokenId
    ) {
        Proposal storage p = proposals[proposalId];
        return (p.passTokenId, p.failTokenId);
    }
    
    /**
     * @notice Get remaining time until voting ends
     */
    function getTimeRemaining(bytes32 proposalId) external view returns (uint256) {
        Proposal storage p = proposals[proposalId];
        if (block.timestamp >= p.votingDeadline) return 0;
        return p.votingDeadline - block.timestamp;
    }
    
    /**
     * @notice Get number of proposals
     */
    function getProposalCount() external view returns (uint256) {
        return proposalIds.length;
    }
    
    /**
     * @notice Get all proposal IDs
     */
    function getAllProposalIds() external view returns (bytes32[] memory) {
        return proposalIds;
    }
    
    /**
     * @notice Check market consensus (which side is winning)
     */
    function getConsensus(bytes32 proposalId) external view returns (
        string memory consensus,
        uint256 confidencePercent
    ) {
        Proposal storage p = proposals[proposalId];
        uint256 total = p.passReserve + p.failReserve;
        
        if (total == 0) return ("NEUTRAL", 50);
        
        uint256 passPrice = (p.failReserve * 100) / total;
        uint256 failPrice = (p.passReserve * 100) / total;
        
        if (passPrice > failPrice) {
            consensus = "PASS";
            confidencePercent = passPrice;
        } else if (failPrice > passPrice) {
            consensus = "FAIL";
            confidencePercent = failPrice;
        } else {
            consensus = "NEUTRAL";
            confidencePercent = 50;
        }
    }
    
    // ============ Admin ============
    
    function setTradingFee(uint256 _fee) external onlyOwner {
        require(_fee <= 500, "Fee too high");
        tradingFee = _fee;
    }
    
    function withdrawFees() external onlyOwner {
        uint256 balance = address(this).balance;
        (bool success, ) = owner().call{value: balance}("");
        require(success, "Transfer failed");
    }
    
    receive() external payable {}
}
