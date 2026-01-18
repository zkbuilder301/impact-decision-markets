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

// Previously deployed contracts
const CONDITIONAL_TOKEN = "0xcA9cC408D9A9FFE7459d1c1fFE2B5287865B20B9";
const IMPACT_MARKET = "0x18F595e4471411Fc5A63B5304a33c2F6761e05BD";

// Read compiled contracts
const ConditionalTokenArtifact = JSON.parse(
    fs.readFileSync("./artifacts/contracts/src/ConditionalToken.sol/ConditionalToken.json", "utf8")
);
const DecisionMarketArtifact = JSON.parse(
    fs.readFileSync("./artifacts/contracts/src/DecisionMarket.sol/DecisionMarket.json", "utf8")
);

async function main() {
    console.log("Completing deployment to Base Sepolia...\n");

    // Setup provider and wallet
    const rpcUrl = envVars.BASE_SEPOLIA_RPC_URL || "https://sepolia.base.org";
    const provider = new ethers.JsonRpcProvider(rpcUrl);
    const wallet = new ethers.Wallet(envVars.PRIVATE_KEY, provider);

    console.log("RPC URL:", rpcUrl);
    console.log("Deployer address:", wallet.address);
    const balance = await provider.getBalance(wallet.address);
    console.log("Balance:", ethers.formatEther(balance), "ETH\n");

    console.log("Previously deployed:");
    console.log("  ConditionalToken:", CONDITIONAL_TOKEN);
    console.log("  ImpactMarket:", IMPACT_MARKET);

    // 3. Deploy DecisionMarket
    console.log("\n3. Deploying DecisionMarket...");
    const DecisionMarketFactory = new ethers.ContractFactory(
        DecisionMarketArtifact.abi,
        DecisionMarketArtifact.bytecode,
        wallet
    );
    const decisionMarket = await DecisionMarketFactory.deploy(CONDITIONAL_TOKEN);
    await decisionMarket.waitForDeployment();
    const decisionMarketAddress = await decisionMarket.getAddress();
    console.log("   DecisionMarket deployed to:", decisionMarketAddress);

    // 4. Authorize markets in ConditionalToken
    console.log("\n4. Authorizing markets in ConditionalToken...");
    const conditionalToken = new ethers.Contract(
        CONDITIONAL_TOKEN,
        ConditionalTokenArtifact.abi,
        wallet
    );

    // Check if already authorized
    const impactAuthorized = await conditionalToken.authorizedMarkets(IMPACT_MARKET);
    if (!impactAuthorized) {
        console.log("   Authorizing ImpactMarket...");
        const tx1 = await conditionalToken.setMarketAuthorization(IMPACT_MARKET, true);
        await tx1.wait();
    } else {
        console.log("   ImpactMarket already authorized");
    }

    console.log("   Authorizing DecisionMarket...");
    const tx2 = await conditionalToken.setMarketAuthorization(decisionMarketAddress, true);
    await tx2.wait();
    console.log("   Markets authorized!");

    // Summary
    console.log("\n========================================");
    console.log("   DEPLOYMENT COMPLETE!");
    console.log("========================================");
    console.log("Network: Base Sepolia (Chain ID: 84532)");
    console.log("----------------------------------------");
    console.log("ConditionalToken:", CONDITIONAL_TOKEN);
    console.log("ImpactMarket:    ", IMPACT_MARKET);
    console.log("DecisionMarket:  ", decisionMarketAddress);
    console.log("========================================\n");

    // Save deployment info
    const deployment = {
        network: "baseSepolia",
        chainId: 84532,
        contracts: {
            ConditionalToken: CONDITIONAL_TOKEN,
            ImpactMarket: IMPACT_MARKET,
            DecisionMarket: decisionMarketAddress
        },
        deployer: wallet.address,
        deployedAt: new Date().toISOString()
    };

    fs.writeFileSync("./deployment.json", JSON.stringify(deployment, null, 2));
    console.log("Deployment info saved to deployment.json");

    // Save contract addresses for frontend
    const contractsConfig = `// Auto-generated contract addresses - Base Sepolia
export const CONTRACTS = {
  CONDITIONAL_TOKEN: "${CONDITIONAL_TOKEN}" as const,
  IMPACT_MARKET: "${IMPACT_MARKET}" as const,
  DECISION_MARKET: "${decisionMarketAddress}" as const,
  CHAIN_ID: 84532,
  NETWORK: "baseSepolia"
} as const;

export const CHAIN_CONFIG = {
  id: 84532,
  name: "Base Sepolia",
  network: "base-sepolia",
  nativeCurrency: {
    name: "Ethereum",
    symbol: "ETH",
    decimals: 18
  },
  rpcUrls: {
    default: { http: ["https://sepolia.base.org"] },
    public: { http: ["https://sepolia.base.org"] }
  },
  blockExplorers: {
    default: { name: "Basescan", url: "https://sepolia.basescan.org" }
  },
  testnet: true
} as const;
`;

    if (!fs.existsSync("./src/lib")) {
        fs.mkdirSync("./src/lib", { recursive: true });
    }
    fs.writeFileSync("./src/lib/contracts.ts", contractsConfig);
    console.log("Contract addresses saved to src/lib/contracts.ts");
}

main()
    .then(() => process.exit(0))
    .catch((error) => {
        console.error("Deployment failed:", error);
        process.exit(1);
    });
