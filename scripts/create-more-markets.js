import { ethers } from "ethers";
import fs from "fs";
import path from "path";
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// Load env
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
    console.log("Creating additional markets on Base Sepolia...\n");

    const rpcUrl = envVars.BASE_SEPOLIA_RPC_URL || "https://sepolia.base.org";
    const provider = new ethers.JsonRpcProvider(rpcUrl);
    const wallet = new ethers.Wallet(envVars.PRIVATE_KEY, provider);

    console.log("Deployer:", wallet.address);
    const balance = await provider.getBalance(wallet.address);
    console.log("Balance:", ethers.formatEther(balance), "ETH\n");

    const impactMarket = new ethers.Contract(IMPACT_MARKET, ImpactMarketArtifact.abi, wallet);
    const decisionMarket = new ethers.Contract(DECISION_MARKET, DecisionMarketArtifact.abi, wallet);

    // ================== Impact Market: BTC Price Q2 2026 ==================
    console.log("1. Creating BTC Price Prediction Market...");
    const btcMarketId = ethers.id("BTC_PRICE_Q2_2026");
    try {
        const tx1 = await impactMarket.createMarket(
            btcMarketId,
            "Bitcoin Price - End of Q2 2026",
            ["Below $80K", "$80K-$100K", "$100K-$120K", "$120K-$150K", "Above $150K"],
            [
                "BTC trades below $80,000",
                "BTC trades between $80K-$100K",
                "BTC trades between $100K-$120K",
                "BTC trades between $120K-$150K",
                "BTC trades above $150,000"
            ],
            Math.floor(Date.now() / 1000) + (90 * 24 * 60 * 60), // 90 days
            { value: ethers.parseEther("0.05") }
        );
        await tx1.wait();
        console.log("   ✓ BTC Price market created!");
    } catch (e) {
        console.log("   Market may already exist:", e.message?.slice(0, 50));
    }

    // ================== Impact Market: ETH $10K Milestone ==================
    console.log("\n2. Creating ETH $10K Milestone Market...");
    const ethMarketId = ethers.id("ETH_10K_MILESTONE_2026");
    try {
        const tx2 = await impactMarket.createMarket(
            ethMarketId,
            "Will ETH reach $10,000 in 2026?",
            ["Yes - Q1", "Yes - Q2", "Yes - Q3", "Yes - Q4", "No"],
            [
                "ETH hits $10K in Q1 2026",
                "ETH hits $10K in Q2 2026",
                "ETH hits $10K in Q3 2026",
                "ETH hits $10K in Q4 2026",
                "ETH does not reach $10K in 2026"
            ],
            Math.floor(Date.now() / 1000) + (365 * 24 * 60 * 60), // 1 year
            { value: ethers.parseEther("0.05") }
        );
        await tx2.wait();
        console.log("   ✓ ETH $10K milestone market created!");
    } catch (e) {
        console.log("   Market may already exist:", e.message?.slice(0, 50));
    }

    // ================== Impact Market: DeFi Summer 2.0 ==================
    console.log("\n3. Creating DeFi TVL Market...");
    const defiMarketId = ethers.id("DEFI_TVL_2026");
    try {
        const tx3 = await impactMarket.createMarket(
            defiMarketId,
            "Total DeFi TVL by End of 2026",
            ["Below $100B", "$100B-$200B", "$200B-$400B", "$400B-$600B", "Above $600B"],
            [
                "DeFi TVL under $100 billion",
                "DeFi TVL between $100B-$200B",
                "DeFi TVL between $200B-$400B",
                "DeFi TVL between $400B-$600B",
                "DeFi TVL exceeds $600 billion"
            ],
            Math.floor(Date.now() / 1000) + (365 * 24 * 60 * 60), // 1 year
            { value: ethers.parseEther("0.05") }
        );
        await tx3.wait();
        console.log("   ✓ DeFi TVL market created!");
    } catch (e) {
        console.log("   Market may already exist:", e.message?.slice(0, 50));
    }

    // ================== Decision Market: Token Burn ==================
    console.log("\n4. Creating Token Burn Proposal...");
    const burnProposalId = ethers.id("PROPOSAL_TOKEN_BURN");
    try {
        const tx4 = await decisionMarket.createProposal(
            burnProposalId,
            "Burn 5% of Treasury Tokens",
            "Permanently burn 5% of protocol treasury tokens to reduce supply and increase scarcity.",
            "Tokenomics",
            5 * 24 * 60 * 60, // 5 days
            { value: ethers.parseEther("0.02") }
        );
        await tx4.wait();
        console.log("   ✓ Token Burn proposal created!");
    } catch (e) {
        console.log("   Proposal may already exist:", e.message?.slice(0, 50));
    }

    // ================== Decision Market: Fee Structure ==================
    console.log("\n5. Creating Fee Reduction Proposal...");
    const feeProposalId = ethers.id("PROPOSAL_FEE_REDUCTION");
    try {
        const tx5 = await decisionMarket.createProposal(
            feeProposalId,
            "Reduce Trading Fees by 50%",
            "Lower protocol trading fees from 0.3% to 0.15% to attract more volume and compete with other DEXs.",
            "Economics",
            7 * 24 * 60 * 60, // 7 days
            { value: ethers.parseEther("0.02") }
        );
        await tx5.wait();
        console.log("   ✓ Fee Reduction proposal created!");
    } catch (e) {
        console.log("   Proposal may already exist:", e.message?.slice(0, 50));
    }

    // ================== Decision Market: New Chain ==================
    console.log("\n6. Creating Solana Expansion Proposal...");
    const solanaProposalId = ethers.id("PROPOSAL_SOLANA_EXPANSION");
    try {
        const tx6 = await decisionMarket.createProposal(
            solanaProposalId,
            "Expand to Solana",
            "Deploy protocol on Solana to access the fast-growing Solana DeFi ecosystem and attract new users.",
            "Expansion",
            10 * 24 * 60 * 60, // 10 days
            { value: ethers.parseEther("0.02") }
        );
        await tx6.wait();
        console.log("   ✓ Solana Expansion proposal created!");
    } catch (e) {
        console.log("   Proposal may already exist:", e.message?.slice(0, 50));
    }

    console.log("\n========================================");
    console.log("   ADDITIONAL MARKETS CREATED!");
    console.log("========================================");
    console.log("\nNew Impact Markets:");
    console.log("  - BTC Price Q2 2026");
    console.log("  - ETH $10K Milestone");
    console.log("  - DeFi TVL 2026");
    console.log("\nNew Decision Markets:");
    console.log("  - Token Burn Proposal");
    console.log("  - Fee Reduction Proposal");
    console.log("  - Solana Expansion Proposal");
    console.log("========================================");
}

main()
    .then(() => process.exit(0))
    .catch((error) => {
        console.error("Error:", error);
        process.exit(1);
    });
