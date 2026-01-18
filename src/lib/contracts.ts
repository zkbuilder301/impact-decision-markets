// Contract ABIs extracted from compiled artifacts
import ConditionalTokenAbi from './abis/ConditionalToken.json';
import ImpactMarketAbi from './abis/ImpactMarket.json';
import DecisionMarketAbi from './abis/DecisionMarket.json';

// Re-export the ABIs
export const CONDITIONAL_TOKEN_ABI = ConditionalTokenAbi.abi;
export const IMPACT_MARKET_ABI = ImpactMarketAbi.abi;
export const DECISION_MARKET_ABI = DecisionMarketAbi.abi;

// Contract addresses on Base Sepolia (deployed Jan 17, 2026)
export const CONTRACTS = {
  CONDITIONAL_TOKEN: "0x0332d300346f536ae3eab1a276a30c72b3305833" as const,
  IMPACT_MARKET: "0x904bf873e720090b941481ea9cd7818e5495baf5" as const,
  DECISION_MARKET: "0x8915e58e3bc2dc5e42b1169b8f783cc2ea624d48" as const,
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

// Helper to get explorer URL
export function getExplorerUrl(address: string, type: 'address' | 'tx' = 'address') {
  return `${CHAIN_CONFIG.blockExplorers.default.url}/${type}/${address}`;
}
