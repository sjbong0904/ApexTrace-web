/** 앱 언어 선택 목록 (languages 테이블 lang 코드와 일치) */
export const APP_LANGUAGES = [
    { code: 'en', label: 'English' },
    { code: 'ja', label: '日本語' },
    { code: 'ko', label: '한국어' },
    { code: 'zh-CN', label: '简体中文（中国大陆）' },
    { code: 'zh-TW', label: '繁體中文（台灣）' },
] as const;

export type AppLanguageCode = (typeof APP_LANGUAGES)[number]['code'];

/** 이전 lang 코드 → BCP 47 (localStorage 마이그레이션) */
export const LEGACY_LANGUAGE_CODES: Record<string, AppLanguageCode> = {
    zh: 'zh-CN',
    'zh-tw': 'zh-TW',
};

export function normalizeLanguageCode(code: string): AppLanguageCode {
    if (Object.hasOwn(LEGACY_LANGUAGE_CODES, code)) return LEGACY_LANGUAGE_CODES[code];
    return APP_LANGUAGES.find((language) => language.code === code)?.code ?? 'en';
}
