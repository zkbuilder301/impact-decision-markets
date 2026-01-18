import { createPublicClient, createWalletClient, http, parseEther, keccak256, toBytes } from "viem";
import { privateKeyToAccount } from "viem/accounts";
import { baseSepolia } from "viem/chains";
import dotenv from "dotenv";
import ImpactMarketABI from "../artifacts/contracts/src/ImpactMarket.sol/ImpactMarket.json" with { type: "json" };
import DecisionMarketABI from "../artifacts/contracts/src/DecisionMarket.sol/DecisionMarket.json" with { type: "json" };
dotenv.config({ path: "./contracts/.env" });

const IMPACT_MARKET = "0x904bf873e720090b941481ea9cd7818e5495baf5";
const DECISION_MARKET = "0x8915e58e3bc2dc5e42b1169b8f783cc2ea624d48";

async function main() {
    console.log("Creating sample markets on new contracts...\n");

    const privateKey = process.env.PRIVATE_KEY;
    if (!privateKey) {
        throw new Error("PRIVATE_KEY not found");
    }

    const account = privateKeyToAccount(`0x${privateKey.replace("0x", "")}`);
    const rpcUrl = process.env.BASE_SEPOLIA_RPC_URL || "https://sepolia.base.org";

    const publicClient = createPublicClient({
        chain: baseSepolia,
        transport: http(rpcUrl),
    });

    const walletClient = createWalletClient({
        account,
        chain: baseSepolia,
        transport: http(rpcUrl),
    });

    // Create Impact Market - Fed Rate Decision
    console.log("1. Creating Fed Rate Decision Impact Market...");
    const fedRateId = keccak256(toBytes("FED_RATE_DECISION_JAN_2026"));
    const resolutionTime = Math.floor(Date.now() / 1000) + 30 * 24 * 60 * 60; // 30 days

    try {
        const hash1 = await walletClient.writeContract({
            address: IMPACT_MARKET,
            abi: ImpactMarketABI.abi,
            functionName: "createMarket",
            args: [
                fedRateId,
                "Fed Rate Decision January 2026",
                ["75bp Cut", "50bp Cut", "25bp Cut", "Rate Hold", "Rate Hike"],
                ["75bp Cut", "50bp Cut", "25bp Cut", "Rate Hold", "Rate Hike"],
                BigInt(resolutionTime),
            ],
            value: parseEther("0.02"),
        });
        await publicClient.waitForTransactionReceipt({ hash: hash1 });
        console.log("   ✓ Fed Rate Market created!");
    } catch (e) {
        console.log("   Market may already exist:", e.message);
    }

    // Create Decision Market - L2 Expansion
    console.log("\n2. Creating L2 Expansion Proposal...");
    const l2ProposalId = keccak256(toBytes("PROPOSAL_L2_EXPANSION"));
    const votingDuration = 14 * 24 * 60 * 60; // 14 days

    try {
        const hash2 = await walletClient.writeContract({
            address: DECISION_MARKET,
            abi: DecisionMarketABI.abi,
            functionName: "createProposal",
            args: [
                l2ProposalId,
                "Expand to Layer 2 Networks",
                "Allocate 8% of treasury to deploy protocol on Arbitrum, Optimism, and Base networks within Q2 2026.",
                "Expansion",
                BigInt(votingDuration),
            ],
            value: parseEther("0.02"),
        });
        await publicClient.waitForTransactionReceipt({ hash: hash2 });
        console.log("   ✓ L2 Expansion Proposal created!");
    } catch (e) {
        console.log("   Proposal may already exist:", e.message);
    }

    console.log("\n✓ Sample markets created!");
}

main()
    .then(() => process.exit(0))
    .catch(console.error);
