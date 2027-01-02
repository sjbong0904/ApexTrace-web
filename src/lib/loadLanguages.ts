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
        webPremium: {
            appFeatures: 'ApexTrace 앱 기능',
            appOnly: '프리미엄은 PC의 ApexTrace 앱에서만 사용할 수 있습니다',
            appOnlyHint: '구독해도 이 웹사이트의 잠긴 기능은 열리지 않습니다.',
            signIn: 'Overwolf로 로그인',
            signInHint: 'ApexTrace 앱에서 사용하는 Overwolf 계정으로 로그인하세요. 프리미엄은 로그인한 계정에 적용됩니다.',
            account: 'Overwolf 계정',
            signedIn: '로그인됨',
            signOut: '로그아웃',
            noSubscription: '이 계정에는 이용 중인 프리미엄 구독이 없습니다',
            noSubscriptionHint: '이미 구독 중이면 요금이 따로 청구됩니다. 구독 여부는 앱 설정에서 확인할 수 있습니다.',
            afterCheckout: '결제가 끝나면 앱에 프리미엄이 적용됩니다. 적용되지 않으면 앱을 다시 시작하세요.',
            inApp: '앱에서 구독하기',
            inAppHint: 'PC에서 ApexTrace를 열고 프리미엄 안내 창에서 구독하기를 누르세요.',
            trial: '첫 구독은 {{days}}일 무료 체험이 제공됩니다',
            billing: '해지할 때까지 자동으로 갱신되며, 결제는 Tebex에서 처리합니다.',
            loginFailed: 'Overwolf에 로그인하지 못했습니다. 다시 시도해 주세요',
            loginCancelled: 'Overwolf 로그인을 취소했습니다',
            loginExpired: '로그인 시간이 만료되었습니다. 다시 로그인해 주세요',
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
        webPremium: {
            appFeatures: 'ApexTraceアプリの機能',
            appOnly: 'プレミアムはPCのApexTraceアプリでのみ利用できます',
            appOnlyHint: '登録しても、このWebサイトのロックされた機能は利用できません。',
            signIn: 'Overwolfでログイン',
            signInHint: 'ApexTraceアプリで使用しているOverwolfアカウントでログインしてください。プレミアムはログインしたアカウントに適用されます。',
            account: 'Overwolfアカウント',
            signedIn: 'ログイン済み',
            signOut: 'ログアウト',
            noSubscription: 'このアカウントには利用中のプレミアムがありません',
            noSubscriptionHint: 'すでに登録済みの場合、料金が別途請求されます。登録状況はアプリの設定で確認できます。',
            afterCheckout: 'お支払いが完了すると、アプリにプレミアムが適用されます。適用されない場合はアプリを再起動してください。',
            inApp: 'アプリで登録',
            inAppHint: 'PCでApexTraceを開き、プレミアムの案内画面で登録してください。',
            trial: '初回登録は{{days}}日間の無料体験付きです',
            billing: '解約するまで自動更新されます。お支払いはTebexが処理します。',
            loginFailed: 'Overwolfにログインできませんでした。もう一度お試しください',
            loginCancelled: 'Overwolfへのログインをキャンセルしました',
            loginExpired: 'ログインの有効期限が切れました。もう一度ログインしてください',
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
        webPremium: {
            appFeatures: 'ApexTrace 应用功能',
            appOnly: 'Premium 仅可在电脑上的 ApexTrace 应用中使用',
            appOnlyHint: '订阅后，本网站上锁定的功能不会解锁。',
            signIn: '使用 Overwolf 登录',
            signInHint: '请使用您在 ApexTrace 应用中使用的 Overwolf 账号登录。Premium 将应用于您登录的账号。',
            account: 'Overwolf 账号',
            signedIn: '已登录',
            signOut: '退出登录',
            noSubscription: '此账号没有正在使用的 Premium 订阅',
            noSubscriptionHint: '如果已经订阅，将会另外收费。您可以在应用设置中查看订阅状态。',
            afterCheckout: '付款完成后，应用中将启用 Premium。如果未启用，请重新启动应用。',
            inApp: '在应用中订阅',
            inAppHint: '在电脑上打开 ApexTrace，然后在 Premium 窗口中订阅。',
            trial: '首次订阅可享 {{days}} 天免费试用',
            billing: '订阅会自动续订，直到您取消为止。付款由 Tebex 处理。',
            loginFailed: '无法登录 Overwolf，请重试',
            loginCancelled: '已取消 Overwolf 登录',
            loginExpired: '登录已过期，请重新登录',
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
        webPremium: {
            appFeatures: 'ApexTrace 應用程式功能',
            appOnly: 'Premium 僅可在電腦上的 ApexTrace 應用程式中使用',
            appOnlyHint: '訂閱後，本網站上鎖定的功能不會解鎖。',
            signIn: '使用 Overwolf 登入',
            signInHint: '請使用您在 ApexTrace 應用程式中使用的 Overwolf 帳號登入。Premium 將套用至您登入的帳號。',
            account: 'Overwolf 帳號',
            signedIn: '已登入',
            signOut: '登出',
            noSubscription: '此帳號沒有使用中的 Premium 訂閱',
            noSubscriptionHint: '如果已經訂閱，將會另外收費。您可以在應用程式設定中查看訂閱狀態。',
            afterCheckout: '付款完成後，應用程式中將啟用 Premium。如果未啟用，請重新啟動應用程式。',
            inApp: '在應用程式中訂閱',
            inAppHint: '在電腦上開啟 ApexTrace，然後在 Premium 視窗中訂閱。',
            trial: '首次訂閱可享 {{days}} 天免費試用',
            billing: '訂閱會自動續訂，直到您取消為止。付款由 Tebex 處理。',
            loginFailed: '無法登入 Overwolf，請再試一次',
            loginCancelled: '已取消 Overwolf 登入',
            loginExpired: '登入已過期，請重新登入',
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
