'use client';

import Link from 'next/link';
import { motion } from 'framer-motion';
import { ConnectButton } from '@rainbow-me/rainbowkit';
import styles from './Header.module.css';

export default function Header() {
    const navItems = [
        { href: '/', label: 'Home' },
        { href: '/impact-markets', label: 'Impact Markets' },
        { href: '/decision-markets', label: 'Decision Markets' },
        { href: '/create', label: 'Create' },
        { href: '/learn', label: 'Learn' },
    ];

    return (
        <motion.header
            className={styles.header}
            initial={{ y: -100, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ duration: 0.6, ease: 'easeOut' }}
        >
            <div className={styles.container}>
                <Link href="/" className={styles.logo}>
                    <span className={styles.logoIcon}>◈</span>
                    <span className={styles.logoText}>ImpactDex</span>
                </Link>

                <nav className={styles.nav}>
                    {navItems.map((item) => (
                        <Link key={item.href} href={item.href} className={styles.navLink}>
                            {item.label}
                        </Link>
                    ))}
                </nav>

                <div className={styles.actions}>
                    <ConnectButton
                        chainStatus="icon"
                        showBalance={false}
                        accountStatus={{
                            smallScreen: 'avatar',
                            largeScreen: 'full',
                        }}
                    />
                </div>
            </div>
        </motion.header>
    );
}
