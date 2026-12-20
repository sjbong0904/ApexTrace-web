import i18n from 'i18next';
import { getLanguage } from '../storage/metaStore';

const CACHE_KEY = 'languages_cache_v6';
type Bundles = Record<string, Record<string, unknown>>;

/** Strings only the website shows; the shared packs do not carry them. English is the code's defaultValue. */
const WEB_ONLY_STRINGS: Bundles = {
    ko: { map: { replayFreeUsed: '오늘 무료 리플레이를 사용했어요 · 내일 다시 채워져요' } },
};

function readCache(): Bundles {
    try {
        return JSON.parse(localStorage.getItem(CACHE_KEY) ?? '{}') ?? {};
    } catch (error) {
        console.warn('Invalid language cache', error);
        return {};
    }
}

function applyBundles(bundles: Bundles) {
    for (const [lang, strings] of Object.entries(bundles)) {
        i18n.addResourceBundle(lang, 'translation', strings, true, true);
        if (WEB_ONLY_STRINGS[lang]) i18n.addResourceBundle(lang, 'translation', WEB_ONLY_STRINGS[lang], true, false);
    }
}

async function download(languages: string[]) {
    const bundles = readCache();
    await Promise.all(languages.map(async (lang) => {
        const strings = await getLanguage(lang);
        if (strings) bundles[lang] = strings;
    }));
    if (!languages.some(lang => bundles[lang])) throw new Error('[i18n] No translations available');
    applyBundles(bundles);
    localStorage.setItem(CACHE_KEY, JSON.stringify(bundles));
}

export async function loadRemoteLanguages(): Promise<void> {
    localStorage.removeItem('languages_cache_v5');
    const cached = readCache();
    const languages = [...new Set([i18n.language, 'en'])];
    if (languages.some(lang => cached[lang])) {
        applyBundles(cached);
        void download(languages)
            .then(() => i18n.changeLanguage(i18n.language))
            .catch(error => console.warn('Language refresh failed', error));
        return;
    }
    await download(languages);
    await i18n.changeLanguage(i18n.language);
}

export async function changeAppLanguage(lang: string): Promise<void> {
    await download([lang]);
    await i18n.changeLanguage(lang);
    localStorage.setItem('app_language', lang);
}
