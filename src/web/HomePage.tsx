import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { LuArrowRight, LuHistory, LuLoaderCircle, LuSearch } from 'react-icons/lu';
import type { RecentSearchProfile } from '../utils/recentSearches';
import { SiteNavEnd, SiteNavMenu } from './SiteNav';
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
    const { t } = useTranslation();
    const inputRef = useRef<HTMLInputElement>(null);
    const [query, setQuery] = useState('');
    const recentItems = recent.slice(0, 5);
    const searchLabel = t('home.search', { defaultValue: 'Search' });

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
                <SiteNavMenu active="search" onSelectSearch={() => inputRef.current?.focus()} onSelectTierTable={onOpenTierList} />
                <SiteNavEnd />
            </header>

            <main className="home-main">
                <div className="brand">
                    <img src="/brand/apextrace-mark-192.png" alt="" width={72} height={72} />
                    <div className="brand-text">
                        <h1 className="brand-name">ApexTrace</h1>
                        <span className="brand-by">
                            by
                            <svg viewBox="0 0 64 64" width={13} height={13} aria-hidden>
                                <path d="M48 15H16L48 49H16" fill="none" stroke="currentColor" strokeWidth={8} strokeLinecap="square" strokeLinejoin="bevel" />
                                <circle cx={16} cy={49} r={8} fill="#F2A42E" />
                            </svg>
                            SiNiz Lab
                        </span>
                    </div>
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
                            enterKeyHint="search"
                            disabled={isSearching}
                        />
                        <span className="kbd" aria-hidden>/</span>
                        <button type="submit" className="search-submit" disabled={isSearching} aria-busy={isSearching}>
                            {searchLabel}
                            {isSearching ? (
                                <LuLoaderCircle className="search-spin" size={16} aria-hidden />
                            ) : (
                                <LuArrowRight size={16} aria-hidden />
                            )}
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
                <span>© 2026 SiNiz Lab</span>
                <nav>
                    <a href="https://sinizlab.com/privacy/">Privacy</a>
                </nav>
            </footer>
        </section>
    );
}
