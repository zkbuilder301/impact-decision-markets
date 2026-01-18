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

// Live market data simulation
const liveMarkets = [
  { name: 'BTC | 75bp Cut', price: '$112,450', change: '+8.2%', positive: true },
  { name: 'ETH | 50bp Cut', price: '$4,280', change: '+5.4%', positive: true },
  { name: 'S&P 500 | Rate Hike', price: '4,890', change: '-3.1%', positive: false },
];

const features = [
  {
    icon: '📊',
    title: 'Impact Markets',
    description: 'Trade assets conditionally based on real-world events. Buy BTC at $110K IF the Fed cuts 75bp.',
    href: '/impact-markets',
    gradient: 'linear-gradient(135deg, #8b5cf6 0%, #6366f1 100%)',
  },
  {
    icon: '🗳️',
    title: 'Decision Markets',
    description: 'Futarchy-powered governance. Let markets guide organizational decisions through PASS/FAIL trading.',
    href: '/decision-markets',
    gradient: 'linear-gradient(135deg, #06b6d4 0%, #0ea5e9 100%)',
  },
  {
    icon: '📚',
    title: 'Learn',
    description: 'Discover how prediction markets are revolutionizing decision-making and price discovery.',
    href: '/learn',
    gradient: 'linear-gradient(135deg, #22c55e 0%, #10b981 100%)',
  },
];

const stats = [
  { value: '$2.4B', label: 'Total Volume' },
  { value: '15K+', label: 'Active Traders' },
  { value: '847', label: 'Markets' },
  { value: '94%', label: 'Accuracy Rate' },
];

export default function Home() {
  return (
    <>
      <GradientBackground />
      <Header />

      <main className={styles.main}>
        {/* Hero Section */}
        <section className={styles.hero}>
          <motion.div
            className={styles.heroContent}
            variants={staggerContainer}
            initial="hidden"
            animate="visible"
          >
            <motion.div variants={fadeInUp} className={styles.badge}>
              <span className={styles.badgeIcon}>✨</span>
              The Future of Prediction Markets
            </motion.div>

            <motion.h1 variants={fadeInUp} className={styles.heroTitle}>
              Trade the{' '}
              <span className="gradient-text">Impossible</span>
              <br />
              With Conditional Markets
            </motion.h1>

            <motion.p variants={fadeInUp} className={styles.heroDescription}>
              Impact Markets let you trade assets based on future events.
              Decision Markets bring wisdom of crowds to governance.
              Welcome to the next frontier.
            </motion.p>

            <motion.div variants={fadeInUp} className={styles.heroCtas}>
              <Link href="/impact-markets" className={styles.primaryCta}>
                Explore Impact Markets
                <span className={styles.ctaArrow}>→</span>
              </Link>
              <Link href="/decision-markets" className={styles.secondaryCta}>
                Try Decision Markets
              </Link>
            </motion.div>

            {/* Live Markets Ticker */}
            <motion.div variants={fadeInUp} className={styles.liveTicker}>
              <div className={styles.tickerLabel}>
                <span className={styles.liveDot} />
                Live Conditional Prices
              </div>
              <div className={styles.tickerItems}>
                {liveMarkets.map((market) => (
                  <div key={market.name} className={styles.tickerItem}>
                    <span className={styles.tickerName}>{market.name}</span>
                    <span className={styles.tickerPrice}>{market.price}</span>
                    <span className={`${styles.tickerChange} ${market.positive ? styles.positive : styles.negative}`}>
                      {market.change}
                    </span>
                  </div>
                ))}
              </div>
            </motion.div>
          </motion.div>
        </section>

        {/* Stats Section */}
        <motion.section
          className={styles.stats}
          initial={{ opacity: 0, y: 40 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
        >
          <div className={styles.statsGrid}>
            {stats.map((stat) => (
              <div key={stat.label} className={styles.statItem}>
                <div className={styles.statValue}>{stat.value}</div>
                <div className={styles.statLabel}>{stat.label}</div>
              </div>
            ))}
          </div>
        </motion.section>

        {/* Features Section */}
        <section className={styles.features}>
          <motion.div
            className={styles.featuresHeader}
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
          >
            <h2 className={styles.sectionTitle}>
              The Next Frontier of{' '}
              <span className="gradient-text">Prediction Markets</span>
            </h2>
            <p className={styles.sectionDescription}>
              Go beyond simple event prediction. Trade assets conditionally and let markets guide decisions.
            </p>
          </motion.div>

          <motion.div
            className={styles.featuresGrid}
            variants={staggerContainer}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
          >
            {features.map((feature) => (
              <motion.div key={feature.title} variants={fadeInUp}>
                <Link href={feature.href} className={styles.featureLink}>
                  <Card variant="glow" className={styles.featureCard}>
                    <div
                      className={styles.featureIcon}
                      style={{ background: feature.gradient }}
                    >
                      {feature.icon}
                    </div>
                    <h3 className={styles.featureTitle}>{feature.title}</h3>
                    <p className={styles.featureDescription}>{feature.description}</p>
                    <div className={styles.featureArrow}>
                      Explore →
                    </div>
                  </Card>
                </Link>
              </motion.div>
            ))}
          </motion.div>
        </section>

        {/* How It Works Section */}
        <section className={styles.howItWorks}>
          <motion.div
            className={styles.howItWorksContent}
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
          >
            <h2 className={styles.sectionTitle}>
              How <span className="gradient-text">Impact Markets</span> Work
            </h2>

            <div className={styles.stepsGrid}>
              <div className={styles.step}>
                <div className={styles.stepNumber}>01</div>
                <h3 className={styles.stepTitle}>Choose Your Scenario</h3>
                <p className={styles.stepDescription}>
                  Select from various conditional scenarios like Fed rate decisions,
                  election outcomes, or regulatory changes.
                </p>
              </div>
              <div className={styles.step}>
                <div className={styles.stepNumber}>02</div>
                <h3 className={styles.stepTitle}>View Conditional Prices</h3>
                <p className={styles.stepDescription}>
                  See real-time asset prices for each scenario. What would BTC
                  be worth if the Fed cuts 75bp vs only 25bp?
                </p>
              </div>
              <div className={styles.step}>
                <div className={styles.stepNumber}>03</div>
                <h3 className={styles.stepTitle}>Place Conditional Orders</h3>
                <p className={styles.stepDescription}>
                  Trade assets that only execute if your chosen scenario occurs.
                  True hedging against specific outcomes.
                </p>
              </div>
            </div>
          </motion.div>
        </section>

        {/* CTA Section */}
        <section className={styles.ctaSection}>
          <motion.div
            className={styles.ctaCard}
            initial={{ opacity: 0, scale: 0.95 }}
            whileInView={{ opacity: 1, scale: 1 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
          >
            <h2 className={styles.ctaTitle}>
              Ready to Trade the Future?
            </h2>
            <p className={styles.ctaDescription}>
              Experience the next generation of prediction markets.
              Trade conditionally, govern collectively.
            </p>
            <div className={styles.ctaButtons}>
              <Link href="/impact-markets" className={styles.primaryCta}>
                Start Trading
              </Link>
              <Link href="/learn" className={styles.secondaryCta}>
                Learn More
              </Link>
            </div>
          </motion.div>
        </section>

        {/* Footer */}
        <footer className={styles.footer}>
          <div className={styles.footerContent}>
            <div className={styles.footerBrand}>
              <span className={styles.logoIcon}>◈</span>
              <span className={styles.logoText}>ImpactDex</span>
            </div>
            <p className={styles.footerText}>
              Built on the vision of Robin Hanson&apos;s Futarchy.
              Powered by the wisdom of markets.
            </p>
            <div className={styles.footerLinks}>
              <Link href="/learn">Documentation</Link>
              <Link href="/impact-markets">Impact Markets</Link>
              <Link href="/decision-markets">Decision Markets</Link>
            </div>
          </div>
        </footer>
      </main>
    </>
  );
}
