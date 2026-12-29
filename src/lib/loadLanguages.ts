import i18n from 'i18next';
import { getLanguage } from '../storage/metaStore';

const CACHE_KEY = 'languages_cache_v6';
type Bundles = Record<string, Record<string, unknown>>;

/** Strings only the website shows; the shared packs do not carry them. English is the code's defaultValue. */
const WEB_ONLY_STRINGS: Bundles = {
    ko: {
        home: {
            search: '검색',
            placeholder: '플레이어 이름',
            searchLabel: 'Apex Legends 플레이어 검색',
            note: 'Apex Legends 플레이어의 매치 기록, 피해량, 이동 동선, 랭크 RP를 볼 수 있습니다. ApexTrace 앱으로 첫 매치를 기록하면 여기에서 검색할 수 있습니다.',
        },
        nav: {
            downloadApp: '앱 다운로드',
            downloadSoon: '출시 준비 중',
        },
        controls: {
            copyLink: '링크 복사',
            copied: '복사됨',
        },
        search: {
            copyFailed: '링크를 복사하지 못했습니다',
        },
        webLock: {
            replay: '매치 리플레이는 ApexTrace 앱에서 이용할 수 있습니다',
            stats: 'ApexTrace 앱의 프리미엄에서 이용할 수 있습니다',
        },
    },
    ja: {
        home: {
            search: '検索',
            placeholder: 'プレイヤー名',
            searchLabel: 'Apex Legendsのプレイヤーを検索',
            note: 'Apex Legendsプレイヤーのマッチ履歴、ダメージ、移動ルート、ランクRPを確認できます。ApexTraceアプリで最初のマッチを記録すると、ここで検索できるようになります。',
        },
        nav: {
            downloadApp: 'アプリをダウンロード',
            downloadSoon: '近日公開',
        },
        controls: {
            copyLink: 'リンクをコピー',
            copied: 'コピーしました',
        },
        search: {
            copyFailed: 'リンクをコピーできませんでした',
        },
        webLock: {
            replay: 'マッチリプレイはApexTraceアプリで利用できます',
            stats: 'ApexTraceアプリのプレミアムで利用できます',
        },
    },
    'zh-CN': {
        home: {
            search: '搜索',
            placeholder: '玩家名称',
            searchLabel: '搜索 Apex Legends 玩家',
            note: '查看 Apex Legends 玩家的对局记录、伤害、移动路线和排位 RP。使用 ApexTrace 应用记录第一场对局后，即可在此搜索到该玩家。',
        },
        nav: {
            downloadApp: '下载应用',
            downloadSoon: '即将推出',
        },
        controls: {
            copyLink: '复制链接',
            copied: '已复制',
        },
        search: {
            copyFailed: '无法复制链接',
        },
        webLock: {
            replay: '比赛回放可在 ApexTrace 应用中使用',
            stats: '可在 ApexTrace 应用的 Premium 中使用',
        },
    },
    'zh-TW': {
        home: {
            search: '搜尋',
            placeholder: '玩家名稱',
            searchLabel: '搜尋 Apex Legends 玩家',
            note: '查看 Apex Legends 玩家的對局記錄、傷害、移動路線與排位 RP。使用 ApexTrace 應用程式記錄第一場對局後，即可在此搜尋到該玩家。',
        },
        nav: {
            downloadApp: '下載應用程式',
            downloadSoon: '即將推出',
        },
        controls: {
            copyLink: '複製連結',
            copied: '已複製',
        },
        search: {
            copyFailed: '無法複製連結',
        },
        webLock: {
            replay: '對戰重播可在 ApexTrace 應用程式中使用',
            stats: '可在 ApexTrace 應用程式的 Premium 中使用',
        },
    },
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
