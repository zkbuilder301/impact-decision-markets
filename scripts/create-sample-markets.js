import { ethers } from "ethers";
import fs from "fs";
import path from "path";
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// Load env from contracts/.env
const envPath = path.join(__dirname, '..', 'contracts', '.env');
const envContent = fs.readFileSync(envPath, 'utf8');
const envVars = {};
envContent.split('\n').forEach(line => {
    if (line && !line.startsWith('#')) {
        const [key, ...values] = line.split('=');
        if (key && values.length) {
            envVars[key.trim()] = values.join('=').trim();
        }
    }
});

// Contract addresses
const IMPACT_MARKET = "0x18F595e4471411Fc5A63B5304a33c2F6761e05BD";
const DECISION_MARKET = "0x72908Fd6a6ca51bA965AfE040f94db35A51937a8";

// Read compiled contracts
const ImpactMarketArtifact = JSON.parse(
    fs.readFileSync("./artifacts/contracts/src/ImpactMarket.sol/ImpactMarket.json", "utf8")
);
const DecisionMarketArtifact = JSON.parse(
    fs.readFileSync("./artifacts/contracts/src/DecisionMarket.sol/DecisionMarket.json", "utf8")
);

async function main() {
    console.log("Creating sample markets on Base Sepolia...\n");

    // Setup provider and wallet
    const rpcUrl = envVars.BASE_SEPOLIA_RPC_URL || "https://sepolia.base.org";
    const provider = new ethers.JsonRpcProvider(rpcUrl);
    const wallet = new ethers.Wallet(envVars.PRIVATE_KEY, provider);

    console.log("Deployer:", wallet.address);
    const balance = await provider.getBalance(wallet.address);
    console.log("Balance:", ethers.formatEther(balance), "ETH\n");

    // Connect to contracts
    const impactMarket = new ethers.Contract(IMPACT_MARKET, ImpactMarketArtifact.abi, wallet);
    const decisionMarket = new ethers.Contract(DECISION_MARKET, DecisionMarketArtifact.abi, wallet);

    // ================== Create Impact Market ==================
    console.log("1. Creating Impact Market: Fed Rate Decision...");

    const marketId = ethers.id("FED_RATE_JAN_2026");
    const scenarios = ["75bp Cut", "50bp Cut", "25bp Cut", "Rate Hold", "Rate Hike"];
    const descriptions = [
        "Aggressive easing - 75 basis points cut",
        "Moderate easing - 50 basis points cut",
        "Gradual easing - 25 basis points cut",
        "No change in rates",
        "Tightening - rate increase"
    ];

    // Resolution time = 7 days from now
    const resolutionTime = Math.floor(Date.now() / 1000) + (7 * 24 * 60 * 60);

    try {
        const tx1 = await impactMarket.createMarket(
            marketId,
            "Fed Rate Decision - January 2026",
            scenarios,
            descriptions,
            resolutionTime,
            { value: ethers.parseEther("0.05") }
        );
        await tx1.wait();
        console.log("   ✓ Impact Market created! Tx:", tx1.hash);
    } catch (e) {
        console.log("   Market may already exist or error:", e.message);
    }

    // ================== Create Decision Market Proposals ==================
    console.log("\n2. Creating Decision Market: L2 Expansion Proposal...");

    const proposalId1 = ethers.id("PROPOSAL_L2_EXPANSION");

    try {
        const tx2 = await decisionMarket.createProposal(
            proposalId1,
            "Expand to Layer 2 Networks",
            "Allocate 8% of treasury to deploy protocol on Arbitrum, Optimism, and Base networks within Q2 2026.",
            "Expansion",
            3 * 24 * 60 * 60, // 3 days
            { value: ethers.parseEther("0.02") }
        );
        await tx2.wait();
        console.log("   ✓ Proposal created! Tx:", tx2.hash);
    } catch (e) {
        console.log("   Proposal may already exist or error:", e.message);
    }

    console.log("\n3. Creating Decision Market: Partnership Proposal...");

    const proposalId2 = ethers.id("PROPOSAL_DEFI_PARTNERSHIP");

    try {
        const tx3 = await decisionMarket.createProposal(
            proposalId2,
            "Strategic Partnership with Protocol X",
            "Form partnership with leading DeFi protocol for shared liquidity and cross-protocol incentives.",
            "Partnership",
            5 * 24 * 60 * 60, // 5 days
            { value: ethers.parseEther("0.02") }
        );
        await tx3.wait();
        console.log("   ✓ Proposal created! Tx:", tx3.hash);
    } catch (e) {
        console.log("   Proposal may already exist or error:", e.message);
    }

    // ================== Summary ==================
    console.log("\n========================================");
    console.log("   SAMPLE MARKETS CREATED!");
    console.log("========================================");
    console.log("\nImpact Markets:");
    console.log("  - Fed Rate Decision (5 scenarios)");
    console.log("\nDecision Markets:");
    console.log("  - L2 Expansion Proposal");
    console.log("  - DeFi Partnership Proposal");
    console.log("\n========================================");
}

main()
    .then(() => process.exit(0))
    .catch((error) => {
        console.error("Error:", error);
        process.exit(1);
    });
