import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { LuHistory, LuSearch } from 'react-icons/lu';
import AppSelect from '../components/AppSelect';
import { APP_LANGUAGES } from '../constants/languages';
import type { RecentSearchProfile } from '../utils/recentSearches';
import './home.css';

type HomePageProps = {
    onSearch: (query: string) => void;
    isSearching: boolean;
    statusMessage: string;
    recent: RecentSearchProfile[];
    onSelectRecent: (profile: RecentSearchProfile) => void;
    onOpenTierList: () => void;
};

const isTypingTarget = (target: EventTarget | null): boolean => {
    if (!(target instanceof HTMLElement)) return false;
    const tag = target.tagName;
    return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target.isContentEditable;
};

export default function HomePage({
    onSearch,
    isSearching,
    statusMessage,
    recent,
    onSelectRecent,
    onOpenTierList,
}: HomePageProps) {
    const { t, i18n } = useTranslation();
    const inputRef = useRef<HTMLInputElement>(null);
    const [query, setQuery] = useState('');
    const recentItems = recent.slice(0, 5);

    useEffect(() => {
        const onKeyDown = (event: KeyboardEvent) => {
            if (event.key !== '/' || event.ctrlKey || event.metaKey || event.altKey) return;
            if (isTypingTarget(event.target)) return;
            event.preventDefault();
            inputRef.current?.focus();
        };
        document.addEventListener('keydown', onKeyDown);
        return () => document.removeEventListener('keydown', onKeyDown);
    }, []);

    const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        if (isSearching) return;
        const trimmed = query.trim();
        if (trimmed) onSearch(trimmed);
    };

    return (
        <section className="home">
            <header className="home-top">
                <AppSelect
                    sizeVariant="sm"
                    value={i18n.language}
                    onChange={(e) => {
                        const newLang = e.target.value;
                        void i18n.changeLanguage(newLang);
                        localStorage.setItem('app_language', newLang);
                    }}
                    title="Select Language"
                >
                    {APP_LANGUAGES.map(({ code, label }) => (
                        <option key={code} value={code}>{label}</option>
                    ))}
                </AppSelect>
            </header>

            <main className="home-main">
                <div className="brand">
                    <img src="/brand/apextrace-mark-192.png" alt="" width={72} height={72} />
                    <span>ApexTrace</span>
                </div>

                <form role="search" onSubmit={handleSubmit}>
                    <div className="search">
                        <LuSearch className="i" size={18} aria-hidden />
                        <input
                            ref={inputRef}
                            type="search"
                            value={query}
                            onChange={(event) => setQuery(event.target.value)}
                            placeholder={t('home.placeholder', { defaultValue: 'Player name' })}
                            aria-label={t('home.searchLabel', { defaultValue: 'Search Apex Legends player' })}
                            disabled={isSearching}
                        />
                        <span className="kbd" aria-hidden>/</span>
                    </div>
                    <div className="actions">
                        <button className="btn" type="submit" disabled={isSearching}>
                            {t('home.search', { defaultValue: 'Search' })}
                        </button>
                        <button className="btn" type="button" onClick={onOpenTierList} disabled={isSearching}>
                            {t('nav.tierTable')}
                        </button>
                    </div>
                </form>

                {statusMessage ? (
                    <p className="home-status" role="status">{statusMessage}</p>
                ) : null}

                <p className="home-note">
                    {t('home.note', {
                        defaultValue: 'Match history, damage, landing routes and ranked RP for Apex Legends players. A player shows up here after their first match recorded with the ApexTrace app.',
                    })}
                </p>

                {recentItems.length > 0 ? (
                    <div className="recent">
                        {recentItems.map((profile) => (
                            <button
                                key={profile.uid}
                                type="button"
                                onClick={() => onSelectRecent(profile)}
                                disabled={isSearching}
                            >
                                <LuHistory size={16} aria-hidden />
                                {profile.name}
                            </button>
                        ))}
                    </div>
                ) : null}
            </main>

            <footer className="home-foot">
                <span>{t('home.footer', { defaultValue: 'Apex Legends match tracker by SiNiz Lab' })}</span>
                <nav>
                    <a href="https://sinizlab.com/privacy/">Privacy</a>
                    <a href="https://sinizlab.com/">SiNiz Lab</a>
                </nav>
            </footer>
        </section>
    );
}
