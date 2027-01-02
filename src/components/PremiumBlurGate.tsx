import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { FaCrown, FaCheck } from 'react-icons/fa';
import AppOnlyNotice from './AppOnlyNotice';
import { fs, space } from '../theme';

export interface PremiumTeaser {
    /** e.g. "Best map" */
    label: string;
    /** e.g. "World's Edge" */
    name: string;
    /** e.g. ["Avg dmg 1,240", "Avg place #6.1", "14 games"] */
    stats: string[];
}

interface PremiumBlurGateProps {
    /** Value headline for this tab, e.g. "See which maps you're losing on". */
    headline: string;
    /** 2–3 concrete things Premium shows here. */
    bullets: string[];
    /** One free row of the player's own data, shown unblurred. */
    teaser: PremiumTeaser | null;
    /** Blurred stand-in for the locked content. */
    children: ReactNode;
}

const GOLD = 'var(--color-rank-first)';

const PremiumBlurGate = ({ headline, bullets, teaser, children }: PremiumBlurGateProps) => {
    const { t } = useTranslation();

    return (
        <div className="premium-blur-gate">
            {/* Sticky anchor follows the stats scrollport so the lock card stays in view. */}
            <div className="premium-blur-sticky">
                <div className="premium-blur-card">
                    <div style={{ display: 'flex', alignItems: 'center', gap: space[4], fontSize: fs.label, fontWeight: 900, letterSpacing: '0.06em', color: GOLD }}>
                        <FaCrown size={12} aria-hidden /> PREMIUM
                    </div>

                    {teaser && (
                        <div className="premium-teaser">
                            <div className="premium-teaser-head">
                                <span className="premium-teaser-label">{teaser.label}</span>
                                <span className="premium-teaser-free">{t('statistics.premiumLock.freePreview', { defaultValue: 'Free preview' })}</span>
                            </div>
                            <div className="premium-teaser-name">{teaser.name}</div>
                            <div className="premium-teaser-stats">
                                {teaser.stats.map((s) => <span key={s}>{s}</span>)}
                            </div>
                        </div>
                    )}

                    <div className="premium-blur-title">{headline}</div>

                    <ul className="premium-blur-bullets">
                        {bullets.map((b) => (
                            <li key={b}><FaCheck size={10} color={GOLD} style={{ flexShrink: 0, marginTop: 4 }} aria-hidden />{b}</li>
                        ))}
                    </ul>

                    <AppOnlyNotice text={t('webLock.stats', { defaultValue: 'Available with Premium in the ApexTrace app' })} />
                    <a className="premium-blur-cta" href="#/premium">{t('premium.purchase.see', { defaultValue: 'See Premium' })}</a>
                </div>
            </div>
            <div aria-hidden inert className="premium-blur-content">
                {children}
            </div>
            <div className="premium-blur-dim" aria-hidden />
        </div>
    );
};

export default PremiumBlurGate;
