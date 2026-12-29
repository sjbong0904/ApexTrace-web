import { useTranslation } from 'react-i18next';
import './siteFooter.css';

/** The documents are static pages in public/, written in English and Korean only. */
const documentPath = (name: 'privacy' | 'terms', language: string): string =>
    language === 'ko' ? `/${name}/ko/` : `/${name}/`;

/** `isCompact` leaves out the tournament note, for screens that give the footer no room to scroll. */
export default function SiteFooter({ isCompact = false }: { isCompact?: boolean }) {
    const { t, i18n } = useTranslation();

    return (
        <footer className={isCompact ? 'site-foot is-compact' : 'site-foot'}>
            <div className="site-foot-text">
                <p>{t('legal.notice', { defaultValue: 'ApexTrace is not affiliated with Electronic Arts Inc. or its licensors. Apex Legends and its game assets are the property of Electronic Arts Inc. and its licensors.' })}</p>
                {!isCompact && (
                    <p>{t('legal.tournaments', { defaultValue: 'ALGS and other official tournaments may restrict third-party apps. Check the tournament rules before you compete. ApexTrace is not responsible for penalties that result from breaking them.' })}</p>
                )}
            </div>
            <div className="site-foot-end">
                <span>© 2026 SiNiz Lab</span>
                <nav>
                    <a href={documentPath('privacy', i18n.language)}>{t('legal.privacy', { defaultValue: 'Privacy Policy' })}</a>
                    <a href={documentPath('terms', i18n.language)}>{t('legal.terms', { defaultValue: 'Terms of Use (EULA)' })}</a>
                </nav>
            </div>
        </footer>
    );
}
