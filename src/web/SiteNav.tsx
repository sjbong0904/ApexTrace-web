import { useTranslation } from 'react-i18next';
import { LuCrown, LuDownload, LuSearch, LuTable } from 'react-icons/lu';
import AppSelect from '../components/AppSelect';
import { OVERWOLF_STORE_URL } from '../constants/app';
import { APP_LANGUAGES } from '../constants/languages';
import { changeAppLanguage } from '../lib/loadLanguages';
import './siteNav.css';

export function SiteNavMenu({
    active,
    onSelectSearch,
    onSelectTierTable,
    onSelectPremium,
}: {
    active: 'search' | 'tierTable' | 'premium';
    onSelectSearch: () => void;
    onSelectTierTable: () => void;
    onSelectPremium: () => void;
}) {
    const { t } = useTranslation();

    return (
        <nav className="site-nav-menu" aria-label="Main">
            <button
                type="button"
                className={active === 'search' ? 'site-nav-link is-active' : 'site-nav-link'}
                aria-current={active === 'search' ? 'page' : undefined}
                onClick={onSelectSearch}
            >
                <LuSearch size={16} aria-hidden />
                {t('home.search', { defaultValue: 'Search' })}
            </button>
            <button
                type="button"
                className={active === 'tierTable' ? 'site-nav-link is-active' : 'site-nav-link'}
                aria-current={active === 'tierTable' ? 'page' : undefined}
                onClick={onSelectTierTable}
            >
                <LuTable size={16} aria-hidden />
                {t('nav.tierTable')}
            </button>
            <button
                type="button"
                className={active === 'premium' ? 'site-nav-link is-active' : 'site-nav-link'}
                aria-current={active === 'premium' ? 'page' : undefined}
                onClick={onSelectPremium}
            >
                <LuCrown size={16} aria-hidden />
                {t('premium.nav', { defaultValue: 'Premium' })}
            </button>
        </nav>
    );
}

export function SiteNavEnd() {
    const { t, i18n } = useTranslation();
    const downloadLabel = t('nav.downloadApp', { defaultValue: 'Download app' });

    return (
        <div className="site-nav-end">
            {OVERWOLF_STORE_URL !== '' ? (
                <a
                    className="site-nav-download"
                    href={OVERWOLF_STORE_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={downloadLabel}
                >
                    <LuDownload size={16} aria-hidden />
                    <span className="site-nav-download-label">{downloadLabel}</span>
                </a>
            ) : (
                <span
                    className="site-nav-download is-pending"
                    aria-disabled="true"
                    title={t('nav.downloadSoon', { defaultValue: 'Coming soon' })}
                    aria-label={downloadLabel}
                >
                    <LuDownload size={16} aria-hidden />
                    <span className="site-nav-download-label">{downloadLabel}</span>
                </span>
            )}
            <AppSelect
                sizeVariant="sm"
                value={i18n.language}
                onChange={(e) => {
                    changeAppLanguage(e.target.value)
                        .catch((error: unknown) => console.error('Language change failed', error));
                }}
                title="Select Language"
            >
                {APP_LANGUAGES.map(({ code, label }) => (
                    <option key={code} value={code}>{label}</option>
                ))}
            </AppSelect>
        </div>
    );
}
