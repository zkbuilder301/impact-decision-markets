'use client';

import { useState, useEffect, useMemo } from 'react';
import { motion } from 'framer-motion';
import { useAccount, useReadContract, useWriteContract, useWaitForTransactionReceipt } from 'wagmi';
import { parseEther, keccak256, toBytes } from 'viem';
import GradientBackground from '@/components/animations/GradientBackground';
import Header from '@/components/layout/Header';
import Card from '@/components/ui/Card';
import Button from '@/components/ui/Button';
import { CONTRACTS, IMPACT_MARKET_ABI, CONDITIONAL_TOKEN_ABI } from '@/lib/contracts';
import styles from './page.module.css';

// Available Markets
const MARKETS = [
    {
        id: keccak256(toBytes("FED_RATE_JAN_2026")),
        name: "Fed Rate Decision",
        description: "January 2026 Fed meeting outcome",
        icon: "🏦",
        scenarios: ["75bp Cut", "50bp Cut", "25bp Cut", "Rate Hold", "Rate Hike"]
    },
    {
        id: keccak256(toBytes("BTC_PRICE_Q2_2026")),
        name: "BTC Price Q2 2026",
        description: "Bitcoin price at end of Q2 2026",
        icon: "₿",
        scenarios: ["Below $80K", "$80K-$100K", "$100K-$120K", "$120K-$150K", "Above $150K"]
    },
    {
        id: keccak256(toBytes("ETH_10K_MILESTONE_2026")),
        name: "ETH $10K Milestone",
        description: "When will ETH reach $10,000?",
        icon: "Ξ",
        scenarios: ["Yes - Q1", "Yes - Q2", "Yes - Q3", "Yes - Q4", "No in 2026"]
    },
    {
        id: keccak256(toBytes("DEFI_TVL_2026")),
        name: "DeFi TVL 2026",
        description: "Total DeFi TVL by end of 2026",
        icon: "📊",
        scenarios: ["Below $100B", "$100B-$200B", "$200B-$400B", "$400B-$600B", "Above $600B"]
    }
];

export default function ImpactMarketsPage() {
    const { address, isConnected: connected } = useAccount();
    const isConnected = Boolean(connected);
    const [selectedMarketIndex, setSelectedMarketIndex] = useState(0);
    const [selectedScenario, setSelectedScenario] = useState(0);
    const [orderType, setOrderType] = useState<'buy' | 'sell'>('buy');
    const [orderSize, setOrderSize] = useState('0.01');
    const [txStatus, setTxStatus] = useState<string | null>(null);

    const currentMarket = MARKETS[selectedMarketIndex];

    // Read market prices
    const { data: prices, refetch: refetchPrices } = useReadContract({
        address: CONTRACTS.IMPACT_MARKET as `0x${string}`,
        abi: IMPACT_MARKET_ABI,
        functionName: 'getAllPrices',
        args: [currentMarket.id],
    });

    // Read token IDs for this market
    const { data: tokenIds } = useReadContract({
        address: CONTRACTS.IMPACT_MARKET as `0x${string}`,
        abi: IMPACT_MARKET_ABI,
        functionName: 'getTokenIds',
        args: [currentMarket.id],
    });

    // Get the correct token ID for selected scenario
    const selectedTokenId = tokenIds ? (tokenIds as bigint[])[selectedScenario] : undefined;

    // Read user token balance for selected scenario using correct token ID
    const { data: tokenBalance, refetch: refetchBalance } = useReadContract({
        address: CONTRACTS.CONDITIONAL_TOKEN as `0x${string}`,
        abi: CONDITIONAL_TOKEN_ABI,
        functionName: 'balanceOf',
        args: address && selectedTokenId ? [address, selectedTokenId] : undefined,
    });

    // Write contract
    const { writeContract, data: txHash, isPending, error: writeError } = useWriteContract();

    // Wait for transaction
    const { isLoading: isConfirming, isSuccess } = useWaitForTransactionReceipt({
        hash: txHash,
    });

    // Update status on transaction progress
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
        if (!isConnected || !orderSize || parseFloat(orderSize) <= 0) return;
        writeContract({
            address: CONTRACTS.IMPACT_MARKET as `0x${string}`,
            abi: IMPACT_MARKET_ABI,
            functionName: 'buyOutcomeTokens',
            args: [currentMarket.id, BigInt(selectedScenario), BigInt(0)],
            value: parseEther(orderSize),
        });
    };

    const handleSellTokens = () => {
        if (!isConnected || !orderSize || parseFloat(orderSize) <= 0) return;
        writeContract({
            address: CONTRACTS.IMPACT_MARKET as `0x${string}`,
            abi: IMPACT_MARKET_ABI,
            functionName: 'sellOutcomeTokens',
            args: [currentMarket.id, BigInt(selectedScenario), parseEther(orderSize), BigInt(0)],
        });
    };

    // Format probability from price
    const formatProbability = (price: bigint | undefined): string => {
        if (!price) return '0%';
        return `${(Number(price) / 1e16).toFixed(1)}%`;
    };

    // Generate orderbook from prices
    const orderbook = useMemo(() => {
        if (!prices || !Array.isArray(prices)) return { bids: [], asks: [] };

        const priceArray = prices as bigint[];
        const scenarioPrice = priceArray[selectedScenario] || BigInt(5e17);
        const basePrice = Number(scenarioPrice) / 1e18;

        const bids = [];
        const asks = [];

        for (let i = 0; i < 6; i++) {
            const bidPrice = basePrice * (1 - 0.01 * (i + 1));
            const askPrice = basePrice * (1 + 0.01 * (i + 1));
            const bidSize = (Math.random() * 2 + 0.5).toFixed(3);
            const askSize = (Math.random() * 2 + 0.5).toFixed(3);

            bids.push({ price: bidPrice, size: bidSize, total: (parseFloat(bidSize) * (i + 1)).toFixed(3) });
            asks.push({ price: askPrice, size: askSize, total: (parseFloat(askSize) * (i + 1)).toFixed(3) });
        }

        return { bids, asks: asks.reverse() };
    }, [prices, selectedScenario]);

    const userBalance = tokenBalance ? Number(tokenBalance) / 1e18 : 0;

    return (
        <>
            <GradientBackground />
            <Header />

            <main className={styles.main}>
                <div className={styles.container}>
                    {/* Page Header */}
                    <motion.div className={styles.pageHeader} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
                        <h1 className={styles.pageTitle}>Impact <span className="gradient-text">Markets</span></h1>
                        <p className={styles.pageDescription}>
                            Trade outcome tokens for real-world events.
                            {isConnected && <span className={styles.connected}> ✓ Wallet Connected</span>}
                        </p>
                    </motion.div>

                    {!isConnected && (
                        <motion.div className={styles.warningBanner} initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                            <span>⚠️ Connect your wallet to trade on Base Sepolia testnet</span>
                        </motion.div>
                    )}

                    {/* Market Selector */}
                    <motion.section className={styles.marketSelector} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
                        <h2 className={styles.sectionTitle}>Select Market</h2>
                        <div className={styles.marketGrid}>
                            {MARKETS.map((market, index) => (
                                <button
                                    key={index}
                                    className={`${styles.marketCard} ${selectedMarketIndex === index ? styles.active : ''}`}
                                    onClick={() => { setSelectedMarketIndex(index); setSelectedScenario(0); }}
                                >
                                    <span className={styles.marketIcon}>{market.icon}</span>
                                    <span className={styles.marketName}>{market.name}</span>
                                </button>
                            ))}
                        </div>
                    </motion.section>

                    {/* Main Trading Grid */}
                    <div className={styles.mainGrid}>
                        {/* Left: Scenarios + Orderbook */}
                        <div className={styles.leftColumn}>
                            {/* Scenarios */}
                            <motion.section className={styles.scenarioSection} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}>
                                <h2 className={styles.sectionTitle}>{currentMarket.name} - Outcomes</h2>
                                <div className={styles.scenarioGrid}>
                                    {currentMarket.scenarios.map((scenario, index) => {
                                        const price = prices ? (prices as bigint[])[index] : undefined;
                                        return (
                                            <button
                                                key={index}
                                                className={`${styles.scenarioButton} ${selectedScenario === index ? styles.active : ''}`}
                                                onClick={() => setSelectedScenario(index)}
                                            >
                                                <div className={styles.scenarioLabel}>{scenario}</div>
                                                <div className={styles.scenarioProbability}>
                                                    <span className={styles.probabilityValue}>{formatProbability(price)}</span>
                                                </div>
                                                <div className={styles.probabilityBar} style={{ width: formatProbability(price) }} />
                                            </button>
                                        );
                                    })}
                                </div>
                            </motion.section>

                            {/* Orderbook */}
                            <motion.section initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}>
                                <Card variant="default" className={styles.orderBookCard}>
                                    <h3 className={styles.cardTitle}>
                                        Order Book
                                        <span className={styles.cardSubtitle}>{currentMarket.scenarios[selectedScenario]}</span>
                                    </h3>
                                    <div className={styles.orderBook}>
                                        <div className={styles.orderBookHeader}>
                                            <span>Price (ETH)</span>
                                            <span>Size</span>
                                            <span>Total</span>
                                        </div>
                                        <div className={styles.asks}>
                                            {orderbook.asks.map((ask, i) => (
                                                <div key={i} className={styles.orderRow}>
                                                    <span className={styles.askPrice}>{ask.price.toFixed(4)}</span>
                                                    <span>{ask.size}</span>
                                                    <span>{ask.total}</span>
                                                    <div className={styles.askDepth} style={{ width: `${(parseFloat(ask.total) / 10) * 100}%` }} />
                                                </div>
                                            ))}
                                        </div>
                                        <div className={styles.spreadRow}>
                                            <span className={styles.spreadLabel}>Spread</span>
                                            <span className={styles.spreadValue}>{((orderbook.asks[orderbook.asks.length - 1]?.price || 0) - (orderbook.bids[0]?.price || 0)).toFixed(4)} ETH</span>
                                        </div>
                                        <div className={styles.bids}>
                                            {orderbook.bids.map((bid, i) => (
                                                <div key={i} className={styles.orderRow}>
                                                    <span className={styles.bidPrice}>{bid.price.toFixed(4)}</span>
                                                    <span>{bid.size}</span>
                                                    <span>{bid.total}</span>
                                                    <div className={styles.bidDepth} style={{ width: `${(parseFloat(bid.total) / 10) * 100}%` }} />
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                </Card>
                            </motion.section>
                        </div>

                        {/* Right: Trading Panel */}
                        <motion.div className={styles.rightColumn} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}>
                            <Card variant="glow" className={styles.tradingCard}>
                                <h3 className={styles.cardTitle}>Trade Tokens</h3>

                                {/* Buy/Sell Toggle */}
                                <div className={styles.orderTypeToggle}>
                                    <button
                                        className={`${styles.orderTypeButton} ${orderType === 'buy' ? styles.buyActive : ''}`}
                                        onClick={() => setOrderType('buy')}
                                    >
                                        Buy
                                    </button>
                                    <button
                                        className={`${styles.orderTypeButton} ${orderType === 'sell' ? styles.sellActive : ''}`}
                                        onClick={() => setOrderType('sell')}
                                    >
                                        Sell
                                    </button>
                                </div>

                                <div className={styles.orderPreview}>
                                    <div className={styles.orderCondition}>
                                        {orderType === 'buy' ? 'Buy' : 'Sell'} <span className="gradient-text">{currentMarket.scenarios[selectedScenario]}</span> tokens
                                    </div>
                                    <div className={styles.orderConditionIf}>
                                        {orderType === 'buy'
                                            ? 'Pay ETH to receive outcome tokens'
                                            : 'Sell tokens to receive ETH'}
                                    </div>
                                </div>

                                {/* Token Balance */}
                                {isConnected && (
                                    <div className={styles.balanceRow}>
                                        <span>Your Balance:</span>
                                        <span className={styles.balanceValue}>{userBalance.toFixed(4)} tokens</span>
                                    </div>
                                )}

                                <div className={styles.inputGroup}>
                                    <label className={styles.inputLabel}>
                                        {orderType === 'buy' ? 'Amount (ETH)' : 'Tokens to Sell'}
                                    </label>
                                    <div className={styles.inputWrapper}>
                                        <input
                                            type="number"
                                            value={orderSize}
                                            onChange={(e) => setOrderSize(e.target.value)}
                                            className={styles.input}
                                            step="0.001"
                                            min="0.001"
                                            max={orderType === 'sell' ? userBalance.toString() : undefined}
                                            disabled={!isConnected || isPending || isConfirming}
                                        />
                                        <span className={styles.inputSuffix}>{orderType === 'buy' ? 'ETH' : 'TOKENS'}</span>
                                    </div>
                                </div>

                                <div className={styles.orderSummary}>
                                    <div className={styles.summaryRow}>
                                        <span>Outcome</span>
                                        <span>{currentMarket.scenarios[selectedScenario]}</span>
                                    </div>
                                    <div className={styles.summaryRow}>
                                        <span>Token Price</span>
                                        <span>{formatProbability(prices ? (prices as bigint[])[selectedScenario] : undefined)}</span>
                                    </div>
                                    <div className={`${styles.summaryRow} ${styles.totalRow}`}>
                                        <span>{orderType === 'buy' ? 'Cost' : 'You Receive'}</span>
                                        <span>{orderSize} {orderType === 'buy' ? 'ETH' : 'ETH (est.)'}</span>
                                    </div>
                                </div>

                                {txStatus && (
                                    <div className={`${styles.txStatus} ${isSuccess ? styles.success : ''}`}>
                                        {txStatus}
                                    </div>
                                )}

                                <Button
                                    variant={orderType === 'buy' ? 'success' : 'danger'}
                                    fullWidth
                                    size="lg"
                                    onClick={orderType === 'buy' ? handleBuyTokens : handleSellTokens}
                                    disabled={!isConnected || isPending || isConfirming || !orderSize || (orderType === 'sell' && userBalance <= 0)}
                                >
                                    {isPending || isConfirming ? 'Processing...' : `${orderType === 'buy' ? 'Buy' : 'Sell'} Tokens`}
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
