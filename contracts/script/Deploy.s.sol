// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "forge-std/Script.sol";
import "../src/ConditionalToken.sol";
import "../src/ImpactMarket.sol";
import "../src/DecisionMarket.sol";

/**
 * @title DeployAll
 * @notice Deploys all Impact & Decision Markets contracts to Base Sepolia
 */
contract DeployAll is Script {
    
    function run() external {
        uint256 deployerPrivateKey = vm.envUint("PRIVATE_KEY");
        
        vm.startBroadcast(deployerPrivateKey);
        
        // 1. Deploy ConditionalToken
        ConditionalToken conditionalToken = new ConditionalToken();
        console.log("ConditionalToken deployed at:", address(conditionalToken));
        
        // 2. Deploy ImpactMarket
        ImpactMarket impactMarket = new ImpactMarket(address(conditionalToken));
        console.log("ImpactMarket deployed at:", address(impactMarket));
        
        // 3. Deploy DecisionMarket
        DecisionMarket decisionMarket = new DecisionMarket(address(conditionalToken));
        console.log("DecisionMarket deployed at:", address(decisionMarket));
        
        // 4. Authorize markets in ConditionalToken
        conditionalToken.setMarketAuthorization(address(impactMarket), true);
        conditionalToken.setMarketAuthorization(address(decisionMarket), true);
        console.log("Markets authorized in ConditionalToken");
        
        vm.stopBroadcast();
        
        // Output for easy copying
        console.log("\n=== DEPLOYMENT SUMMARY ===");
        console.log("Network: Base Sepolia");
        console.log("ConditionalToken:", address(conditionalToken));
        console.log("ImpactMarket:", address(impactMarket));
        console.log("DecisionMarket:", address(decisionMarket));
    }
}

/**
 * @title CreateSampleMarkets
 * @notice Creates sample markets for testing after deployment
 */
contract CreateSampleMarkets is Script {
    
    function run() external {
        uint256 deployerPrivateKey = vm.envUint("PRIVATE_KEY");
        address impactMarketAddr = vm.envAddress("IMPACT_MARKET_ADDRESS");
        address decisionMarketAddr = vm.envAddress("DECISION_MARKET_ADDRESS");
        
        vm.startBroadcast(deployerPrivateKey);
        
        ImpactMarket impactMarket = ImpactMarket(payable(impactMarketAddr));
        DecisionMarket decisionMarket = DecisionMarket(payable(decisionMarketAddr));
        
        // Create Impact Market for Fed Rate Decision
        string[] memory scenarios = new string[](5);
        scenarios[0] = "75bp Cut";
        scenarios[1] = "50bp Cut";
        scenarios[2] = "25bp Cut";
        scenarios[3] = "Rate Hold";
        scenarios[4] = "Rate Hike";
        
        string[] memory descriptions = new string[](5);
        descriptions[0] = "Aggressive easing - 75 basis points cut";
        descriptions[1] = "Moderate easing - 50 basis points cut";
        descriptions[2] = "Gradual easing - 25 basis points cut";
        descriptions[3] = "No change in rates";
        descriptions[4] = "Tightening - rate increase";
        
        impactMarket.createMarket{value: 0.05 ether}(
            keccak256("FED_RATE_JAN_2026"),
            "Fed Rate Decision - January 2026",
            scenarios,
            descriptions,
            block.timestamp + 7 days
        );
        console.log("Impact Market created: Fed Rate Decision");
        
        // Create Decision Market proposals
        decisionMarket.createProposal{value: 0.02 ether}(
            keccak256("PROPOSAL_L2_EXPANSION"),
            "Expand to Layer 2 Networks",
            "Allocate 8% of treasury to deploy protocol on Arbitrum, Optimism, and Base networks within Q2.",
            "Expansion",
            3 days
        );
        console.log("Decision Market created: L2 Expansion");
        
        decisionMarket.createProposal{value: 0.02 ether}(
            keccak256("PROPOSAL_PARTNERSHIP"),
            "Partner with DeFi Protocol X",
            "Form strategic partnership with Protocol X for shared liquidity pools and cross-protocol incentives.",
            "Partnership",
            5 days
        );
        console.log("Decision Market created: Partnership");
        
        vm.stopBroadcast();
        
        console.log("\n=== SAMPLE MARKETS CREATED ===");
    }
}
