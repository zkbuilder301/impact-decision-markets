'use client';

import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { useAccount, useReadContract, useWriteContract, useWaitForTransactionReceipt } from 'wagmi';
import { parseEther, keccak256, toBytes } from 'viem';
import GradientBackground from '@/components/animations/GradientBackground';
import Header from '@/components/layout/Header';
import Card from '@/components/ui/Card';
import Button from '@/components/ui/Button';
import { CONTRACTS, DECISION_MARKET_ABI, CONDITIONAL_TOKEN_ABI } from '@/lib/contracts';
import styles from './page.module.css';

// All Decision Market Proposals
const PROPOSALS = [
    {
        id: keccak256(toBytes("PROPOSAL_L2_EXPANSION")),
        title: "Expand to Layer 2 Networks",
        description: "Allocate 8% of treasury to deploy protocol on Arbitrum, Optimism, and Base networks within Q2 2026.",
        category: "Expansion",
        icon: "🌐"
    },
    {
        id: keccak256(toBytes("PROPOSAL_DEFI_PARTNERSHIP")),
        title: "Strategic Partnership with Protocol X",
        description: "Form partnership with leading DeFi protocol for shared liquidity and cross-protocol incentives.",
        category: "Partnership",
        icon: "🤝"
    },
    {
        id: keccak256(toBytes("PROPOSAL_TOKEN_BURN")),
        title: "Burn 5% of Treasury Tokens",
        description: "Permanently burn 5% of protocol treasury tokens to reduce supply and increase scarcity.",
        category: "Tokenomics",
        icon: "🔥"
    },
    {
        id: keccak256(toBytes("PROPOSAL_FEE_REDUCTION")),
        title: "Reduce Trading Fees by 50%",
        description: "Lower protocol trading fees from 0.3% to 0.15% to attract more volume and compete with other DEXs.",
        category: "Economics",
        icon: "📉"
    },
    {
        id: keccak256(toBytes("PROPOSAL_SOLANA_EXPANSION")),
        title: "Expand to Solana",
        description: "Deploy protocol on Solana to access the fast-growing Solana DeFi ecosystem and attract new users.",
        category: "Expansion",
        icon: "☀️"
    }
];

export default function DecisionMarketsPage() {
    const { address, isConnected: connected } = useAccount();
    const isConnected = Boolean(connected);
    const [selectedProposal, setSelectedProposal] = useState(0);
    const [tradeType, setTradeType] = useState<'pass' | 'fail'>('pass');
    const [orderType, setOrderType] = useState<'buy' | 'sell'>('buy');
    const [tradeAmount, setTradeAmount] = useState('0.01');
    const [txStatus, setTxStatus] = useState<string | null>(null);

    const currentProposal = PROPOSALS[selectedProposal];

    // Read prices
    const { data: prices, refetch: refetchPrices } = useReadContract({
        address: CONTRACTS.DECISION_MARKET as `0x${string}`,
        abi: DECISION_MARKET_ABI,
        functionName: 'getPrices',
        args: [currentProposal.id],
    });

    // Read consensus
    const { data: consensus } = useReadContract({
        address: CONTRACTS.DECISION_MARKET as `0x${string}`,
        abi: DECISION_MARKET_ABI,
        functionName: 'getConsensus',
        args: [currentProposal.id],
    });

    // Read time remaining
    const { data: timeRemaining } = useReadContract({
        address: CONTRACTS.DECISION_MARKET as `0x${string}`,
        abi: DECISION_MARKET_ABI,
        functionName: 'getTimeRemaining',
        args: [currentProposal.id],
    });

    // Read token IDs for this proposal
    const { data: proposalTokenIds } = useReadContract({
        address: CONTRACTS.DECISION_MARKET as `0x${string}`,
        abi: DECISION_MARKET_ABI,
        functionName: 'getTokenIds',
        args: [currentProposal.id],
    });

    // Get the correct token ID for selected trade type
    const selectedTokenId = proposalTokenIds
        ? (tradeType === 'pass'
            ? (proposalTokenIds as [bigint, bigint])[0]
            : (proposalTokenIds as [bigint, bigint])[1])
        : undefined;

    // Read token balance using correct token ID
    const { data: tokenBalance, refetch: refetchBalance } = useReadContract({
        address: CONTRACTS.CONDITIONAL_TOKEN as `0x${string}`,
        abi: CONDITIONAL_TOKEN_ABI,
        functionName: 'balanceOf',
        args: address && selectedTokenId ? [address, selectedTokenId] : undefined,
    });

    // Write contract for buying tokens
    const { writeContract, data: txHash, isPending, error: writeError } = useWriteContract();

    // Wait for transaction
    const { isLoading: isConfirming, isSuccess } = useWaitForTransactionReceipt({
        hash: txHash,
    });

    useEffect(() => {
        if (isPending) setTxStatus('Waiting for wallet confirmation...');
        else if (isConfirming) setTxStatus('Transaction confirming...');
        else if (isSuccess) {
            setTxStatus('Transaction confirmed! ✓');
            refetchPrices();
            refetchBalance();
            setTimeout(() => setTxStatus(null), 3000);
        } else if (writeError) {
            setTxStatus(`Error: ${writeError.message.slice(0, 50)}...`);
            setTimeout(() => setTxStatus(null), 5000);
        } else {
            setTxStatus(null);
        }
    }, [isPending, isConfirming, isSuccess, writeError, refetchPrices, refetchBalance]);

    const handleBuyTokens = () => {
        if (!isConnected || !tradeAmount || parseFloat(tradeAmount) <= 0) return;
        writeContract({
            address: CONTRACTS.DECISION_MARKET as `0x${string}`,
            abi: DECISION_MARKET_ABI,
            functionName: 'buyTokens',
            args: [currentProposal.id, tradeType === 'pass', BigInt(0)],
            value: parseEther(tradeAmount),
        });
    };

    const handleSellTokens = () => {
        if (!isConnected || !tradeAmount || parseFloat(tradeAmount) <= 0) return;
        writeContract({
            address: CONTRACTS.DECISION_MARKET as `0x${string}`,
            abi: DECISION_MARKET_ABI,
            functionName: 'sellTokens',
            args: [currentProposal.id, tradeType === 'pass', parseEther(tradeAmount), BigInt(0)],
        });
    };

    const formatProbability = (price: bigint | undefined): string => {
        if (!price) return '50%';
        return `${(Number(price) / 1e16).toFixed(1)}%`;
    };

    const formatTimeRemaining = (seconds: bigint | undefined): string => {
        if (!seconds) return 'Unknown';
        const secs = Number(seconds);
        if (secs <= 0) return 'Ended';
        const days = Math.floor(secs / 86400);
        const hours = Math.floor((secs % 86400) / 3600);
        if (days > 0) return `${days}d ${hours}h`;
        const mins = Math.floor((secs % 3600) / 60);
        return `${hours}h ${mins}m`;
    };

    const passPrice = prices ? (prices as [bigint, bigint])[0] : undefined;
    const failPrice = prices ? (prices as [bigint, bigint])[1] : undefined;
    const consensusResult = consensus ? (consensus as [string, bigint])[0] : 'NEUTRAL';
    const confidencePercent = consensus ? Number((consensus as [string, bigint])[1]) : 50;
    const userBalance = tokenBalance ? Number(tokenBalance) / 1e18 : 0;

    return (
        <>
            <GradientBackground />
            <Header />

            <main className={styles.main}>
                <div className={styles.container}>
                    {/* Page Header */}
                    <motion.div className={styles.pageHeader} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
                        <h1 className={styles.pageTitle}>Decision <span className="gradient-text">Markets</span></h1>
                        <p className={styles.pageDescription}>
                            Futarchy-powered governance. Trade PASS/FAIL tokens to influence decisions.
                            {isConnected && <span className={styles.connected}> ✓ Wallet Connected</span>}
                        </p>
                    </motion.div>

                    {!isConnected && (
                        <motion.div className={styles.warningBanner} initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                            <span>⚠️ Connect your wallet to trade on Base Sepolia testnet</span>
                        </motion.div>
                    )}

                    {/* Proposal Grid */}
                    <motion.section className={styles.proposalGrid} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
                        <h2 className={styles.sectionTitle}>Active Proposals ({PROPOSALS.length})</h2>
                        <div className={styles.proposalCards}>
                            {PROPOSALS.map((proposal, index) => (
                                <button
                                    key={index}
                                    className={`${styles.proposalCard} ${selectedProposal === index ? styles.active : ''}`}
                                    onClick={() => setSelectedProposal(index)}
                                >
                                    <span className={styles.proposalIcon}>{proposal.icon}</span>
                                    <div className={styles.proposalInfo}>
                                        <span className={styles.proposalCategory}>{proposal.category}</span>
                                        <span className={styles.proposalTitle}>{proposal.title}</span>
                                    </div>
                                </button>
                            ))}
                        </div>
                    </motion.section>

                    {/* Main Content Grid */}
                    <div className={styles.mainGrid}>
                        {/* Proposal Details */}
                        <motion.div className={styles.proposalDetails} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}>
                            <Card variant="glow" className={styles.proposalDetailCard}>
                                <div className={styles.proposalHeader}>
                                    <span className={styles.proposalCategoryBadge}>{currentProposal.category}</span>
                                    <span className={styles.proposalTime}>⏰ {formatTimeRemaining(timeRemaining as bigint | undefined)}</span>
                                </div>
                                <h2 className={styles.proposalMainTitle}>{currentProposal.title}</h2>
                                <p className={styles.proposalDesc}>{currentProposal.description}</p>

                                {/* Price Comparison */}
                                <div className={styles.priceComparison}>
                                    <div className={`${styles.priceBox} ${styles.passPrice}`}>
                                        <span className={styles.priceLabel}>PASS</span>
                                        <span className={styles.priceValue}>{formatProbability(passPrice)}</span>
                                    </div>
                                    <div className={styles.vsIndicator}>vs</div>
                                    <div className={`${styles.priceBox} ${styles.failPrice}`}>
                                        <span className={styles.priceLabel}>FAIL</span>
                                        <span className={styles.priceValue}>{formatProbability(failPrice)}</span>
                                    </div>
                                </div>

                                {/* Consensus Bar */}
                                <div className={styles.consensusBar}>
                                    <div className={styles.passBar} style={{ width: `${Number(passPrice || BigInt(5e17)) / 1e16}%` }} />
                                    <div className={styles.failBar} style={{ width: `${Number(failPrice || BigInt(5e17)) / 1e16}%` }} />
                                </div>

                                <div className={styles.consensusResult}>
                                    <span>Market Consensus:</span>
                                    <span className={consensusResult === 'PASS' ? styles.passConsensus : consensusResult === 'FAIL' ? styles.failConsensus : ''}>
                                        {consensusResult} ({confidencePercent}% confidence)
                                    </span>
                                </div>
                            </Card>
                        </motion.div>

                        {/* Trading Section */}
                        <motion.div className={styles.tradingSection} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}>
                            <Card variant="glow" className={styles.tradeCard}>
                                <h3 className={styles.cardTitle}>Trade Tokens</h3>

                                {/* Buy/Sell Toggle */}
                                <div className={styles.orderTypeToggle}>
                                    <button
                                        className={`${styles.orderTypeBtn} ${orderType === 'buy' ? styles.buyActive : ''}`}
                                        onClick={() => setOrderType('buy')}
                                    >
                                        Buy
                                    </button>
                                    <button
                                        className={`${styles.orderTypeBtn} ${orderType === 'sell' ? styles.sellActive : ''}`}
                                        onClick={() => setOrderType('sell')}
                                    >
                                        Sell
                                    </button>
                                </div>

                                {/* Token Toggle */}
                                <div className={styles.tradeToggle}>
                                    <button
                                        className={`${styles.tradeButton} ${tradeType === 'pass' ? styles.passActive : ''}`}
                                        onClick={() => setTradeType('pass')}
                                    >
                                        <span>PASS</span>
                                        <span className={styles.tokenPrice}>{formatProbability(passPrice)}</span>
                                    </button>
                                    <button
                                        className={`${styles.tradeButton} ${tradeType === 'fail' ? styles.failActive : ''}`}
                                        onClick={() => setTradeType('fail')}
                                    >
                                        <span>FAIL</span>
                                        <span className={styles.tokenPrice}>{formatProbability(failPrice)}</span>
                                    </button>
                                </div>

                                {/* Token Balance */}
                                {isConnected && (
                                    <div className={styles.balanceRow}>
                                        <span>Your {tradeType.toUpperCase()} Balance:</span>
                                        <span className={styles.balanceValue}>{userBalance.toFixed(4)} tokens</span>
                                    </div>
                                )}

                                <div className={styles.inputGroup}>
                                    <label className={styles.inputLabel}>
                                        {orderType === 'buy' ? 'Amount (ETH)' : 'Tokens to Sell'}
                                    </label>
                                    <div className={styles.inputWrapper}>
                                        <span className={styles.inputPrefix}>Ξ</span>
                                        <input
                                            type="number"
                                            value={tradeAmount}
                                            onChange={(e) => setTradeAmount(e.target.value)}
                                            className={styles.input}
                                            step="0.001"
                                            min="0.001"
                                            max={orderType === 'sell' ? userBalance.toString() : undefined}
                                            disabled={!isConnected || isPending || isConfirming}
                                        />
                                    </div>
                                </div>

                                <div className={styles.tradeSummary}>
                                    <div className={styles.summaryRow}>
                                        <span>Token Type</span>
                                        <span className={tradeType === 'pass' ? styles.positive : styles.negative}>
                                            {tradeType.toUpperCase()}
                                        </span>
                                    </div>
                                    <div className={styles.summaryRow}>
                                        <span>Token Price</span>
                                        <span>{formatProbability(tradeType === 'pass' ? passPrice : failPrice)}</span>
                                    </div>
                                    <div className={`${styles.summaryRow} ${styles.totalRow}`}>
                                        <span>{orderType === 'buy' ? 'Cost' : 'You Receive'}</span>
                                        <span>{tradeAmount} ETH</span>
                                    </div>
                                </div>

                                {txStatus && (
                                    <div className={`${styles.txStatus} ${isSuccess ? styles.success : ''}`}>
                                        {txStatus}
                                    </div>
                                )}

                                <Button
                                    variant={orderType === 'buy' ? (tradeType === 'pass' ? 'success' : 'danger') : 'secondary'}
                                    fullWidth
                                    size="lg"
                                    onClick={orderType === 'buy' ? handleBuyTokens : handleSellTokens}
                                    disabled={!isConnected || isPending || isConfirming || !tradeAmount || (orderType === 'sell' && userBalance <= 0)}
                                >
                                    {isPending || isConfirming ? 'Processing...' : `${orderType === 'buy' ? 'Buy' : 'Sell'} ${tradeType.toUpperCase()} Tokens`}
                                </Button>

                                {txHash && (
                                    <a href={`https://sepolia.basescan.org/tx/${txHash}`} target="_blank" rel="noopener noreferrer" className={styles.txLink}>
                                        View transaction on Basescan →
                                    </a>
                                )}
                            </Card>
                        </motion.div>
                    </div>
                </div>
            </main>
        </>
    );
}
