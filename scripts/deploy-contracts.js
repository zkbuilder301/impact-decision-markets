import hre from "hardhat";
import fs from "fs";
import { createPublicClient, createWalletClient, http, formatEther } from "viem";
import { privateKeyToAccount } from "viem/accounts";
import { baseSepolia } from "viem/chains";

async function main() {
    console.log("Deploying contracts to Base Sepolia...\n");

    const privateKey = process.env.PRIVATE_KEY;
    if (!privateKey) {
        throw new Error("PRIVATE_KEY not found in environment");
    }

    const account = privateKeyToAccount(`0x${privateKey.replace('0x', '')}`);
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

    console.log("Deployer:", account.address);
    const balance = await publicClient.getBalance({ address: account.address });
    console.log("Balance:", formatEther(balance), "ETH\n");

    // Get contract artifacts
    const conditionalTokenArtifact = await hre.artifacts.readArtifact("ConditionalToken");
    const impactMarketArtifact = await hre.artifacts.readArtifact("ImpactMarket");
    const decisionMarketArtifact = await hre.artifacts.readArtifact("DecisionMarket");

    // Deploy ConditionalToken
    console.log("1. Deploying ConditionalToken...");
    const conditionalTokenHash = await walletClient.deployContract({
        abi: conditionalTokenArtifact.abi,
        bytecode: conditionalTokenArtifact.bytecode,
    });
    const conditionalTokenReceipt = await publicClient.waitForTransactionReceipt({ hash: conditionalTokenHash });
    const conditionalTokenAddress = conditionalTokenReceipt.contractAddress;
    console.log("   ConditionalToken:", conditionalTokenAddress);

    // Deploy ImpactMarket
    console.log("\n2. Deploying ImpactMarket...");
    const impactMarketHash = await walletClient.deployContract({
        abi: impactMarketArtifact.abi,
        bytecode: impactMarketArtifact.bytecode,
        args: [conditionalTokenAddress],
    });
    const impactMarketReceipt = await publicClient.waitForTransactionReceipt({ hash: impactMarketHash });
    const impactMarketAddress = impactMarketReceipt.contractAddress;
    console.log("   ImpactMarket:", impactMarketAddress);

    // Deploy DecisionMarket
    console.log("\n3. Deploying DecisionMarket...");
    const decisionMarketHash = await walletClient.deployContract({
        abi: decisionMarketArtifact.abi,
        bytecode: decisionMarketArtifact.bytecode,
        args: [conditionalTokenAddress],
    });
    const decisionMarketReceipt = await publicClient.waitForTransactionReceipt({ hash: decisionMarketHash });
    const decisionMarketAddress = decisionMarketReceipt.contractAddress;
    console.log("   DecisionMarket:", decisionMarketAddress);

    // Authorize markets
    console.log("\n4. Authorizing markets...");
    const authHash1 = await walletClient.writeContract({
        address: conditionalTokenAddress,
        abi: conditionalTokenArtifact.abi,
        functionName: "setMarketAuthorization",
        args: [impactMarketAddress, true],
    });
    await publicClient.waitForTransactionReceipt({ hash: authHash1 });

    const authHash2 = await walletClient.writeContract({
        address: conditionalTokenAddress,
        abi: conditionalTokenArtifact.abi,
        functionName: "setMarketAuthorization",
        args: [decisionMarketAddress, true],
    });
    await publicClient.waitForTransactionReceipt({ hash: authHash2 });
    console.log("   Markets authorized!");

    // Save deployment info
    const deployment = {
        network: "baseSepolia",
        chainId: 84532,
        deployer: account.address,
        contracts: {
            ConditionalToken: conditionalTokenAddress,
            ImpactMarket: impactMarketAddress,
            DecisionMarket: decisionMarketAddress,
        },
        timestamp: new Date().toISOString(),
    };

    fs.writeFileSync("contracts/deployment.json", JSON.stringify(deployment, null, 2));
    console.log("\n✓ Deployment saved to contracts/deployment.json");

    console.log("\n========================================");
    console.log("   DEPLOYMENT COMPLETE!");
    console.log("========================================");
    console.log(`ConditionalToken: ${conditionalTokenAddress}`);
    console.log(`ImpactMarket:     ${impactMarketAddress}`);
    console.log(`DecisionMarket:   ${decisionMarketAddress}`);
    console.log("========================================");
}

main()
    .then(() => process.exit(0))
    .catch((error) => {
        console.error(error);
        process.exit(1);
    });
