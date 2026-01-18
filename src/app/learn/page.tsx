'use client';

import { motion } from 'framer-motion';
import Link from 'next/link';
import GradientBackground from '@/components/animations/GradientBackground';
import Header from '@/components/layout/Header';
import Card from '@/components/ui/Card';
import styles from './page.module.css';

const fadeInUp = {
    hidden: { opacity: 0, y: 30 },
    visible: { opacity: 1, y: 0 },
};

const staggerContainer = {
    hidden: { opacity: 0 },
    visible: {
        opacity: 1,
        transition: {
            staggerChildren: 0.15,
        },
    },
};

const topics = [
    {
        id: 'prediction-markets',
        icon: '🎯',
        title: 'What are Prediction Markets?',
        description: 'Financial markets for trading on the outcomes of future events.',
        content: `
      <p>Prediction markets are exchange-traded markets where participants buy and sell contracts whose payoffs depend on the outcome of future events. Unlike traditional financial markets that trade stocks or commodities, prediction markets trade on <strong>information</strong>.</p>
      
      <h4>Key Characteristics:</h4>
      <ul>
        <li><strong>Price = Probability</strong>: A contract trading at $0.70 implies a 70% probability of that outcome</li>
        <li><strong>Binary Outcomes</strong>: Most markets resolve to either $1 (correct) or $0 (incorrect)</li>
        <li><strong>Information Aggregation</strong>: Prices aggregate dispersed knowledge from many participants</li>
        <li><strong>Real-Time Updates</strong>: Prices adjust instantly as new information becomes available</li>
      </ul>
      
      <h4>Why They Work:</h4>
      <p>Prediction markets harness the "wisdom of crowds" - the idea that the collective judgment of a diverse group is often more accurate than any individual expert. When traders put real money at stake, they have strong incentives to research and trade on accurate information.</p>
    `,
    },
    {
        id: 'impact-markets',
        icon: '📊',
        title: 'Impact Markets Explained',
        description: 'Trade assets conditionally based on real-world events.',
        content: `
      <p><strong>Impact Markets</strong> represent the next evolution of prediction markets. Instead of simply predicting event outcomes, Impact Markets let you trade assets at prices <em>conditional</em> on specific scenarios occurring.</p>
      
      <h4>How They Work:</h4>
      <p>Imagine you want to know: "What will Bitcoin be worth if the Federal Reserve cuts rates by 75 basis points?" Impact Markets provide this answer directly through market prices.</p>
      
      <h4>Key Benefits:</h4>
      <ul>
        <li><strong>Direct Price Revelation</strong>: Discover the causal impact of events on asset prices</li>
        <li><strong>True Hedging</strong>: Hedge against specific outcomes, not just general market movements</li>
        <li><strong>Model Risk Reduction</strong>: Use market-derived prices instead of personal models</li>
        <li><strong>Scenario Analysis</strong>: Compare asset values across multiple possible futures</li>
      </ul>
      
      <h4>Example:</h4>
      <p>A trader believes Bitcoin will surge if the Fed announces aggressive rate cuts. They can place a conditional order: "Buy 1 BTC at $112,000 IF the Fed cuts 75bp." This order only executes if that specific scenario occurs.</p>
    `,
    },
    {
        id: 'decision-markets',
        icon: '🗳️',
        title: 'Decision Markets & Futarchy',
        description: 'Let markets guide organizational decisions.',
        content: `
      <p><strong>Decision Markets</strong> (also known as Futarchy) use prediction market mechanisms to guide governance decisions. Instead of voting directly on proposals, participants trade on the expected outcomes of different decisions.</p>
      
      <h4>The Futarchy Concept:</h4>
      <p>Economist Robin Hanson proposed: "Vote on values, but bet on beliefs." Organizations define success metrics, then let markets predict which policies best achieve those metrics.</p>
      
      <h4>How It Works:</h4>
      <ol>
        <li><strong>Proposal Creation</strong>: A governance proposal is submitted</li>
        <li><strong>Token Creation</strong>: PASS and FAIL tokens are created</li>
        <li><strong>Market Trading</strong>: Traders buy/sell based on their predictions</li>
        <li><strong>Decision Made</strong>: If PASS trades higher, the proposal passes</li>
        <li><strong>Settlement</strong>: Winning tokens pay $1, losers pay $0</li>
      </ol>
      
      <h4>Why It's Better:</h4>
      <ul>
        <li><strong>Incentive Alignment</strong>: Traders profit by being right, not by holding influence</li>
        <li><strong>Continuous Signal</strong>: Markets provide real-time feedback on proposals</li>
        <li><strong>Wisdom of Crowds</strong>: Aggregates information from all participants</li>
        <li><strong>Reduced Manipulation</strong>: Expensive to manipulate markets vs. voting</li>
      </ul>
    `,
    },
    {
        id: 'benefits',
        icon: '✨',
        title: 'Benefits & Use Cases',
        description: 'Real-world applications of conditional markets.',
        content: `
      <h4>For Traders:</h4>
      <ul>
        <li><strong>Precise Hedging</strong>: Protect against specific scenarios, not just general volatility</li>
        <li><strong>Alpha Generation</strong>: Profit from accurate scenario predictions</li>
        <li><strong>Portfolio Optimization</strong>: Allocate based on conditional expectations</li>
      </ul>
      
      <h4>For DAOs & Organizations:</h4>
      <ul>
        <li><strong>Better Governance</strong>: Market-guided decisions based on collective wisdom</li>
        <li><strong>Reduced Politics</strong>: Decisions based on expected outcomes, not lobbying</li>
        <li><strong>Transparent Process</strong>: All trading is on-chain and verifiable</li>
      </ul>
      
      <h4>For Institutions:</h4>
      <ul>
        <li><strong>Risk Management</strong>: Hedge regulatory and policy risks</li>
        <li><strong>Strategic Planning</strong>: Price scenarios for business decisions</li>
        <li><strong>Information Discovery</strong>: Learn market expectations for key events</li>
      </ul>
      
      <h4>Real-World Examples:</h4>
      <ul>
        <li>Central bank policy impact on crypto assets</li>
        <li>Election outcomes on sector-specific stocks</li>
        <li>Regulatory decisions on DeFi protocols</li>
        <li>DAO treasury allocation decisions</li>
      </ul>
    `,
    },
    {
        id: 'robin-hanson',
        icon: '👨‍🔬',
        title: "Robin Hanson's Vision",
        description: 'The economist who pioneered Futarchy.',
        content: `
      <p><strong>Robin Hanson</strong> is an economist at George Mason University who has spent decades researching prediction markets and their applications to governance.</p>
      
      <h4>Key Ideas:</h4>
      
      <p><strong>"Vote on values, bet on beliefs"</strong> - Hanson argues that while we should democratically choose our goals, we should use markets to determine the best policies to achieve them.</p>
      
      <h4>The Futarchy Proposal (2000):</h4>
      <p>In his seminal paper, Hanson proposed that governments could use prediction markets to choose policies. Citizens would vote on a "welfare metric" (e.g., GDP per capita), then markets would predict which policies maximize that metric.</p>
      
      <h4>Why Markets Beat Voting:</h4>
      <ul>
        <li><strong>Skin in the Game</strong>: Traders risk real money, incentivizing accuracy</li>
        <li><strong>Continuous Updating</strong>: Markets adjust instantly to new information</li>
        <li><strong>Aggregation</strong>: Combines knowledge from many sources</li>
        <li><strong>Anti-Manipulation</strong>: Manipulation attempts create profit opportunities for others</li>
      </ul>
      
      <h4>Modern Applications:</h4>
      <p>While no government has adopted full Futarchy, DAOs are now implementing decision markets for treasury management, protocol upgrades, and strategic decisions. The crypto ecosystem is bringing Hanson's vision to life.</p>
    `,
    },
];

const faqs = [
    {
        question: 'How are conditional prices determined?',
        answer: 'Conditional prices are set by supply and demand in the market. Traders who believe an asset will be worth more in a given scenario will buy, pushing prices up. The market price represents the aggregate expectation of all participants.',
    },
    {
        question: 'What happens if my conditional order scenario doesn\'t occur?',
        answer: 'If the scenario you traded on doesn\'t occur, your order simply doesn\'t execute. You keep your funds and face no loss. This is the key benefit of conditional orders - you only trade if your specific scenario happens.',
    },
    {
        question: 'How do PASS/FAIL tokens get priced?',
        answer: 'PASS and FAIL tokens are priced by the market based on the perceived likelihood and desirability of a proposal passing. If traders think a proposal will pass AND is good for the organization, PASS tokens will trade higher.',
    },
    {
        question: 'Can markets be manipulated?',
        answer: 'While any market can theoretically be manipulated, prediction markets are relatively resistant. Manipulation attempts create arbitrage opportunities - if someone pushes prices away from true value, informed traders profit by trading against them.',
    },
    {
        question: 'What makes Impact Markets different from options?',
        answer: 'Unlike options which give you the right to buy/sell at a fixed price, Impact Markets reveal conditional asset prices. You\'re not just hedging price movements - you\'re discovering what an asset would be worth under specific scenarios.',
    },
];

export default function LearnPage() {
    return (
        <>
            <GradientBackground />
            <Header />

            <main className={styles.main}>
                <div className={styles.container}>
                    {/* Hero Section */}
                    <motion.div
                        className={styles.hero}
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.5 }}
                    >
                        <div className={styles.heroIcon}>📚</div>
                        <h1 className={styles.heroTitle}>
                            Learn About <span className="gradient-text">Prediction Markets</span>
                        </h1>
                        <p className={styles.heroDescription}>
                            Discover how Impact Markets and Decision Markets are revolutionizing
                            trading and governance. From basics to advanced concepts.
                        </p>
                    </motion.div>

                    {/* Topic Cards */}
                    <motion.section
                        className={styles.topicsSection}
                        variants={staggerContainer}
                        initial="hidden"
                        animate="visible"
                    >
                        <div className={styles.topicsGrid}>
                            {topics.map((topic) => (
                                <motion.div key={topic.id} variants={fadeInUp}>
                                    <Card variant="glow" className={styles.topicCard}>
                                        <div className={styles.topicIcon}>{topic.icon}</div>
                                        <h2 className={styles.topicTitle}>{topic.title}</h2>
                                        <p className={styles.topicDescription}>{topic.description}</p>
                                        <div
                                            className={styles.topicContent}
                                            dangerouslySetInnerHTML={{ __html: topic.content }}
                                        />
                                    </Card>
                                </motion.div>
                            ))}
                        </div>
                    </motion.section>

                    {/* Key Concepts Banner */}
                    <motion.section
                        className={styles.conceptsBanner}
                        initial={{ opacity: 0, y: 20 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        viewport={{ once: true }}
                        transition={{ duration: 0.5 }}
                    >
                        <Card variant="gradient" className={styles.conceptsCard}>
                            <h2 className={styles.conceptsTitle}>Key Concepts to Remember</h2>
                            <div className={styles.conceptsGrid}>
                                <div className={styles.concept}>
                                    <div className={styles.conceptNumber}>01</div>
                                    <h3>Price = Probability</h3>
                                    <p>Market prices directly reflect collective probability assessments</p>
                                </div>
                                <div className={styles.concept}>
                                    <div className={styles.conceptNumber}>02</div>
                                    <h3>Skin in the Game</h3>
                                    <p>Traders with real money at stake have incentives to be accurate</p>
                                </div>
                                <div className={styles.concept}>
                                    <div className={styles.conceptNumber}>03</div>
                                    <h3>Wisdom of Crowds</h3>
                                    <p>Aggregate judgment often exceeds individual expert opinions</p>
                                </div>
                                <div className={styles.concept}>
                                    <div className={styles.conceptNumber}>04</div>
                                    <h3>Conditional Execution</h3>
                                    <p>Orders only execute if specific scenarios materialize</p>
                                </div>
                            </div>
                        </Card>
                    </motion.section>

                    {/* FAQ Section */}
                    <motion.section
                        className={styles.faqSection}
                        initial={{ opacity: 0, y: 20 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        viewport={{ once: true }}
                        transition={{ duration: 0.5 }}
                    >
                        <h2 className={styles.sectionTitle}>Frequently Asked Questions</h2>
                        <div className={styles.faqGrid}>
                            {faqs.map((faq, index) => (
                                <Card key={index} variant="default" className={styles.faqCard}>
                                    <h3 className={styles.faqQuestion}>{faq.question}</h3>
                                    <p className={styles.faqAnswer}>{faq.answer}</p>
                                </Card>
                            ))}
                        </div>
                    </motion.section>

                    {/* CTA Section */}
                    <motion.section
                        className={styles.ctaSection}
                        initial={{ opacity: 0, scale: 0.95 }}
                        whileInView={{ opacity: 1, scale: 1 }}
                        viewport={{ once: true }}
                        transition={{ duration: 0.5 }}
                    >
                        <Card variant="glow" className={styles.ctaCard}>
                            <h2 className={styles.ctaTitle}>Ready to Start Trading?</h2>
                            <p className={styles.ctaDescription}>
                                Put your knowledge into practice. Explore Impact Markets for conditional
                                asset trading or Decision Markets for futarchy-powered governance.
                            </p>
                            <div className={styles.ctaButtons}>
                                <Link href="/impact-markets" className={styles.primaryCta}>
                                    Try Impact Markets →
                                </Link>
                                <Link href="/decision-markets" className={styles.secondaryCta}>
                                    Try Decision Markets →
                                </Link>
                            </div>
                        </Card>
                    </motion.section>
                </div>
            </main>
        </>
    );
}
