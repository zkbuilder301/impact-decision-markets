'use client';

import { motion } from 'framer-motion';
import styles from './Card.module.css';

interface CardProps {
    children: React.ReactNode;
    variant?: 'default' | 'glow' | 'gradient';
    hover?: boolean;
    onClick?: () => void;
    className?: string;
}

export default function Card({
    children,
    variant = 'default',
    hover = true,
    onClick,
    className = '',
}: CardProps) {
    return (
        <motion.div
            className={`${styles.card} ${styles[variant]} ${className}`}
            onClick={onClick}
            whileHover={hover ? { y: -4, scale: 1.01 } : {}}
            transition={{ duration: 0.2 }}
            style={{ cursor: onClick ? 'pointer' : 'default' }}
        >
            {children}
        </motion.div>
    );
}
