'use client';

import { useReadContract, useWriteContract, useAccount, useWaitForTransactionReceipt } from 'wagmi';
import { parseEther, formatEther } from 'viem';
import { CONTRACTS, IMPACT_MARKET_ABI, DECISION_MARKET_ABI, CONDITIONAL_TOKEN_ABI } from './contracts';

// ================== Impact Market Hooks ==================

export function useImpactMarketData(marketId: `0x${string}`) {
    const { data: market } = useReadContract({
        address: CONTRACTS.IMPACT_MARKET as `0x${string}`,
        abi: IMPACT_MARKET_ABI,
        functionName: 'getMarket',
        args: [marketId],
    });

    const { data: scenarios } = useReadContract({
        address: CONTRACTS.IMPACT_MARKET as `0x${string}`,
        abi: IMPACT_MARKET_ABI,
        functionName: 'getScenarios',
        args: [marketId],
    });

    const { data: prices } = useReadContract({
        address: CONTRACTS.IMPACT_MARKET as `0x${string}`,
        abi: IMPACT_MARKET_ABI,
        functionName: 'getAllPrices',
        args: [marketId],
    });

    return { market, scenarios, prices };
}

export function useBuyOutcomeTokens() {
    const { writeContract, data: hash, isPending, error } = useWriteContract();

    const { isLoading: isConfirming, isSuccess } = useWaitForTransactionReceipt({
        hash,
    });

    const buyTokens = (marketId: `0x${string}`, outcomeIndex: number, amount: string, minTokens: bigint = BigInt(0)) => {
        writeContract({
            address: CONTRACTS.IMPACT_MARKET as `0x${string}`,
            abi: IMPACT_MARKET_ABI,
            functionName: 'buyOutcomeTokens',
            args: [marketId, BigInt(outcomeIndex), minTokens],
            value: parseEther(amount),
        });
    };

    return { buyTokens, hash, isPending, isConfirming, isSuccess, error };
}

// ================== Decision Market Hooks ==================

export function useDecisionMarketData(proposalId: `0x${string}`) {
    const { data: proposal } = useReadContract({
        address: CONTRACTS.DECISION_MARKET as `0x${string}`,
        abi: DECISION_MARKET_ABI,
        functionName: 'getProposal',
        args: [proposalId],
    });

    const { data: prices } = useReadContract({
        address: CONTRACTS.DECISION_MARKET as `0x${string}`,
        abi: DECISION_MARKET_ABI,
        functionName: 'getPrices',
        args: [proposalId],
    });

    const { data: consensus } = useReadContract({
        address: CONTRACTS.DECISION_MARKET as `0x${string}`,
        abi: DECISION_MARKET_ABI,
        functionName: 'getConsensus',
        args: [proposalId],
    });

    const { data: timeRemaining } = useReadContract({
        address: CONTRACTS.DECISION_MARKET as `0x${string}`,
        abi: DECISION_MARKET_ABI,
        functionName: 'getTimeRemaining',
        args: [proposalId],
    });

    return { proposal, prices, consensus, timeRemaining };
}

export function useBuyDecisionTokens() {
    const { writeContract, data: hash, isPending, error } = useWriteContract();

    const { isLoading: isConfirming, isSuccess } = useWaitForTransactionReceipt({
        hash,
    });

    const buyTokens = (proposalId: `0x${string}`, buyPass: boolean, amount: string, minTokens: bigint = BigInt(0)) => {
        writeContract({
            address: CONTRACTS.DECISION_MARKET as `0x${string}`,
            abi: DECISION_MARKET_ABI,
            functionName: 'buyTokens',
            args: [proposalId, buyPass, minTokens],
            value: parseEther(amount),
        });
    };

    return { buyTokens, hash, isPending, isConfirming, isSuccess, error };
}

// ================== All Markets Hooks ==================

export function useAllImpactMarkets() {
    const { data: marketIds } = useReadContract({
        address: CONTRACTS.IMPACT_MARKET as `0x${string}`,
        abi: IMPACT_MARKET_ABI,
        functionName: 'getAllMarketIds',
    });

    const { data: marketCount } = useReadContract({
        address: CONTRACTS.IMPACT_MARKET as `0x${string}`,
        abi: IMPACT_MARKET_ABI,
        functionName: 'getMarketCount',
    });

    return { marketIds, marketCount };
}

export function useAllDecisionProposals() {
    const { data: proposalIds } = useReadContract({
        address: CONTRACTS.DECISION_MARKET as `0x${string}`,
        abi: DECISION_MARKET_ABI,
        functionName: 'getAllProposalIds',
    });

    const { data: proposalCount } = useReadContract({
        address: CONTRACTS.DECISION_MARKET as `0x${string}`,
        abi: DECISION_MARKET_ABI,
        functionName: 'getProposalCount',
    });

    return { proposalIds, proposalCount };
}

// ================== Token Balance Hooks ==================

export function useTokenBalance(tokenId: bigint) {
    const { address } = useAccount();

    const { data: balance } = useReadContract({
        address: CONTRACTS.CONDITIONAL_TOKEN as `0x${string}`,
        abi: CONDITIONAL_TOKEN_ABI,
        functionName: 'balanceOf',
        args: address ? [address, tokenId] : undefined,
    });

    return balance;
}

// ================== Helpers ==================

export function formatPrice(price: bigint | undefined): string {
    if (!price) return '0.00';
    return (Number(price) / 1e18).toFixed(4);
}

export function formatProbability(price: bigint | undefined): string {
    if (!price) return '0%';
    return `${(Number(price) / 1e16).toFixed(1)}%`;
}
