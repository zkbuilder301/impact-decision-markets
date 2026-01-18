'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import { useAccount, useWriteContract, useWaitForTransactionReceipt } from 'wagmi';
import { parseEther, keccak256, toBytes } from 'viem';
import GradientBackground from '@/components/animations/GradientBackground';
import Header from '@/components/layout/Header';
import Card from '@/components/ui/Card';
import Button from '@/components/ui/Button';
import { CONTRACTS, IMPACT_MARKET_ABI, DECISION_MARKET_ABI } from '@/lib/contracts';
import styles from './page.module.css';

export default function CreateMarketPage() {
    const { isConnected: connected } = useAccount();
    const isConnected = Boolean(connected);

    const [marketType, setMarketType] = useState<'impact' | 'decision'>('impact');
    const [marketName, setMarketName] = useState('');
    const [description, setDescription] = useState('');
    const [scenarios, setScenarios] = useState(['', '', '']);
    const [duration, setDuration] = useState(7); // days
    const [liquidity, setLiquidity] = useState('0.05');
    const [txStatus, setTxStatus] = useState<string | null>(null);

    const { writeContract, data: txHash, isPending, error: writeError } = useWriteContract();
    const { isLoading: isConfirming, isSuccess } = useWaitForTransactionReceipt({ hash: txHash });

    const addScenario = () => {
        if (scenarios.length < 10) {
            setScenarios([...scenarios, '']);
        }
    };

    const removeScenario = (index: number) => {
        if (scenarios.length > 2) {
            setScenarios(scenarios.filter((_, i) => i !== index));
        }
    };

    const updateScenario = (index: number, value: string) => {
        const newScenarios = [...scenarios];
        newScenarios[index] = value;
        setScenarios(newScenarios);
    };

    const createImpactMarket = () => {
        if (!isConnected || !marketName || scenarios.some(s => !s)) return;

        const marketId = keccak256(toBytes(marketName.toUpperCase().replace(/\s+/g, '_')));
        const resolutionTime = Math.floor(Date.now() / 1000) + (duration * 24 * 60 * 60);

        writeContract({
            address: CONTRACTS.IMPACT_MARKET as `0x${string}`,
            abi: IMPACT_MARKET_ABI,
            functionName: 'createMarket',
            args: [
                marketId,
                description || marketName,
                scenarios.filter(s => s), // scenario names
                scenarios.filter(s => s).map(s => s), // scenario descriptions (same as names for simplicity)
                BigInt(resolutionTime)
            ],
            value: parseEther(liquidity),
        });
    };

    const createDecisionMarket = () => {
        if (!isConnected || !marketName) return;

        const proposalId = keccak256(toBytes(marketName.toUpperCase().replace(/\s+/g, '_')));
        const votingDuration = duration * 24 * 60 * 60;

        writeContract({
            address: CONTRACTS.DECISION_MARKET as `0x${string}`,
            abi: DECISION_MARKET_ABI,
            functionName: 'createProposal',
            args: [
                proposalId,
                marketName,
                description,
                'Community', // category
                BigInt(votingDuration)
            ],
            value: parseEther(liquidity),
        });
    };

    const handleCreate = () => {
        if (marketType === 'impact') {
            createImpactMarket();
        } else {
            createDecisionMarket();
        }
    };

    return (
        <>
            <GradientBackground />
            <Header />

            <main className={styles.main}>
                <div className={styles.container}>
                    <motion.div className={styles.pageHeader} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
                        <h1 className={styles.pageTitle}>Create <span className="gradient-text">Market</span></h1>
                        <p className={styles.pageDescription}>
                            Launch your own prediction market or governance proposal.
                            {isConnected && <span className={styles.connected}> ✓ Wallet Connected</span>}
                        </p>
                    </motion.div>

                    {!isConnected && (
                        <motion.div className={styles.warningBanner} initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                            <span>⚠️ Connect your wallet to create markets on Base Sepolia</span>
                        </motion.div>
                    )}

                    <motion.div className={styles.createGrid} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
                        <Card variant="glow" className={styles.createCard}>
                            <h2 className={styles.sectionTitle}>Market Type</h2>
                            <div className={styles.typeToggle}>
                                <button
                                    className={`${styles.typeButton} ${marketType === 'impact' ? styles.active : ''}`}
                                    onClick={() => setMarketType('impact')}
                                >
                                    <span className={styles.typeIcon}>📊</span>
                                    <div>
                                        <strong>Impact Market</strong>
                                        <p>Multiple outcomes prediction</p>
                                    </div>
                                </button>
                                <button
                                    className={`${styles.typeButton} ${marketType === 'decision' ? styles.active : ''}`}
                                    onClick={() => setMarketType('decision')}
                                >
                                    <span className={styles.typeIcon}>⚖️</span>
                                    <div>
                                        <strong>Decision Market</strong>
                                        <p>PASS/FAIL governance vote</p>
                                    </div>
                                </button>
                            </div>

                            <div className={styles.formGroup}>
                                <label className={styles.label}>Market Title *</label>
                                <input
                                    type="text"
                                    value={marketName}
                                    onChange={(e) => setMarketName(e.target.value)}
                                    placeholder={marketType === 'impact' ? "e.g., BTC Price End of 2026" : "e.g., Implement Token Buyback"}
                                    className={styles.input}
                                    maxLength={100}
                                />
                            </div>

                            <div className={styles.formGroup}>
                                <label className={styles.label}>Description</label>
                                <textarea
                                    value={description}
                                    onChange={(e) => setDescription(e.target.value)}
                                    placeholder="Describe your market or proposal..."
                                    className={styles.textarea}
                                    rows={3}
                                />
                            </div>

                            {marketType === 'impact' && (
                                <div className={styles.formGroup}>
                                    <label className={styles.label}>Outcomes ({scenarios.length}/10) *</label>
                                    <div className={styles.scenarioList}>
                                        {scenarios.map((scenario, index) => (
                                            <div key={index} className={styles.scenarioInput}>
                                                <input
                                                    type="text"
                                                    value={scenario}
                                                    onChange={(e) => updateScenario(index, e.target.value)}
                                                    placeholder={`Outcome ${index + 1}`}
                                                    className={styles.input}
                                                />
                                                {scenarios.length > 2 && (
                                                    <button
                                                        className={styles.removeBtn}
                                                        onClick={() => removeScenario(index)}
                                                    >
                                                        ✕
                                                    </button>
                                                )}
                                            </div>
                                        ))}
                                    </div>
                                    {scenarios.length < 10 && (
                                        <button className={styles.addBtn} onClick={addScenario}>
                                            + Add Outcome
                                        </button>
                                    )}
                                </div>
                            )}

                            <div className={styles.formRow}>
                                <div className={styles.formGroup}>
                                    <label className={styles.label}>Duration (days)</label>
                                    <input
                                        type="number"
                                        value={duration}
                                        onChange={(e) => setDuration(Number(e.target.value))}
                                        min={1}
                                        max={365}
                                        className={styles.input}
                                    />
                                </div>
                                <div className={styles.formGroup}>
                                    <label className={styles.label}>Initial Liquidity (ETH)</label>
                                    <input
                                        type="number"
                                        value={liquidity}
                                        onChange={(e) => setLiquidity(e.target.value)}
                                        step="0.01"
                                        min="0.01"
                                        className={styles.input}
                                    />
                                </div>
                            </div>

                            <div className={styles.summary}>
                                <div className={styles.summaryRow}>
                                    <span>Market Type</span>
                                    <span>{marketType === 'impact' ? 'Impact Market' : 'Decision Market'}</span>
                                </div>
                                <div className={styles.summaryRow}>
                                    <span>Outcomes</span>
                                    <span>{marketType === 'impact' ? `${scenarios.filter(s => s).length} scenarios` : 'PASS / FAIL'}</span>
                                </div>
                                <div className={styles.summaryRow}>
                                    <span>Duration</span>
                                    <span>{duration} days</span>
                                </div>
                                <div className={`${styles.summaryRow} ${styles.totalRow}`}>
                                    <span>Required ETH</span>
                                    <span>{liquidity} ETH</span>
                                </div>
                            </div>

                            {txStatus && (
                                <div className={`${styles.txStatus} ${isSuccess ? styles.success : ''}`}>
                                    {txStatus}
                                </div>
                            )}

                            {writeError && (
                                <div className={styles.error}>
                                    Error: {writeError.message.slice(0, 100)}...
                                </div>
                            )}

                            <Button
                                variant="primary"
                                fullWidth
                                size="lg"
                                onClick={handleCreate}
                                disabled={!isConnected || isPending || isConfirming || !marketName || (marketType === 'impact' && scenarios.filter(s => s).length < 2)}
                            >
                                {isPending || isConfirming ? 'Creating...' : `Create ${marketType === 'impact' ? 'Market' : 'Proposal'}`}
                            </Button>

                            {txHash && (
                                <a href={`https://sepolia.basescan.org/tx/${txHash}`} target="_blank" rel="noopener noreferrer" className={styles.txLink}>
                                    View transaction on Basescan →
                                </a>
                            )}
                        </Card>
                    </motion.div>
                </div>
            </main>
        </>
    );
}
