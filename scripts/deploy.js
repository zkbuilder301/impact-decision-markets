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

// Read compiled contracts
const ConditionalTokenArtifact = JSON.parse(
    fs.readFileSync("./artifacts/contracts/src/ConditionalToken.sol/ConditionalToken.json", "utf8")
);
const ImpactMarketArtifact = JSON.parse(
    fs.readFileSync("./artifacts/contracts/src/ImpactMarket.sol/ImpactMarket.json", "utf8")
);
const DecisionMarketArtifact = JSON.parse(
    fs.readFileSync("./artifacts/contracts/src/DecisionMarket.sol/DecisionMarket.json", "utf8")
);

async function main() {
    console.log("Deploying contracts to Base Sepolia...\n");

    // Setup provider and wallet
    const rpcUrl = envVars.BASE_SEPOLIA_RPC_URL || "https://sepolia.base.org";
    const provider = new ethers.JsonRpcProvider(rpcUrl);
    const wallet = new ethers.Wallet(envVars.PRIVATE_KEY, provider);

    console.log("RPC URL:", rpcUrl);
    console.log("Deployer address:", wallet.address);
    const balance = await provider.getBalance(wallet.address);
    console.log("Balance:", ethers.formatEther(balance), "ETH\n");

    if (balance === 0n) {
        console.error("Error: No ETH balance. Please fund your wallet with Base Sepolia testnet ETH.");
        process.exit(1);
    }

    // 1. Deploy ConditionalToken
    console.log("1. Deploying ConditionalToken...");
    const ConditionalTokenFactory = new ethers.ContractFactory(
        ConditionalTokenArtifact.abi,
        ConditionalTokenArtifact.bytecode,
        wallet
    );
    const conditionalToken = await ConditionalTokenFactory.deploy();
    await conditionalToken.waitForDeployment();
    const conditionalTokenAddress = await conditionalToken.getAddress();
    console.log("   ConditionalToken deployed to:", conditionalTokenAddress);

    // 2. Deploy ImpactMarket
    console.log("\n2. Deploying ImpactMarket...");
    const ImpactMarketFactory = new ethers.ContractFactory(
        ImpactMarketArtifact.abi,
        ImpactMarketArtifact.bytecode,
        wallet
    );
    const impactMarket = await ImpactMarketFactory.deploy(conditionalTokenAddress);
    await impactMarket.waitForDeployment();
    const impactMarketAddress = await impactMarket.getAddress();
    console.log("   ImpactMarket deployed to:", impactMarketAddress);

    // 3. Deploy DecisionMarket
    console.log("\n3. Deploying DecisionMarket...");
    const DecisionMarketFactory = new ethers.ContractFactory(
        DecisionMarketArtifact.abi,
        DecisionMarketArtifact.bytecode,
        wallet
    );
    const decisionMarket = await DecisionMarketFactory.deploy(conditionalTokenAddress);
    await decisionMarket.waitForDeployment();
    const decisionMarketAddress = await decisionMarket.getAddress();
    console.log("   DecisionMarket deployed to:", decisionMarketAddress);

    // 4. Authorize markets in ConditionalToken
    console.log("\n4. Authorizing markets in ConditionalToken...");
    const tx1 = await conditionalToken.setMarketAuthorization(impactMarketAddress, true);
    await tx1.wait();
    const tx2 = await conditionalToken.setMarketAuthorization(decisionMarketAddress, true);
    await tx2.wait();
    console.log("   Markets authorized!");

    // Summary
    console.log("\n========================================");
    console.log("   DEPLOYMENT COMPLETE!");
    console.log("========================================");
    console.log("Network: Base Sepolia (Chain ID: 84532)");
    console.log("----------------------------------------");
    console.log("ConditionalToken:", conditionalTokenAddress);
    console.log("ImpactMarket:    ", impactMarketAddress);
    console.log("DecisionMarket:  ", decisionMarketAddress);
    console.log("========================================\n");

    // Save deployment info
    const deployment = {
        network: "baseSepolia",
        chainId: 84532,
        contracts: {
            ConditionalToken: conditionalTokenAddress,
            ImpactMarket: impactMarketAddress,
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
  CONDITIONAL_TOKEN: "${conditionalTokenAddress}" as const,
  IMPACT_MARKET: "${impactMarketAddress}" as const,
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

    // Ensure directory exists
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
