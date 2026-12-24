/** 언어 선택 목록 (API 언어팩의 lang 코드와 일치) */
export const APP_LANGUAGES = [
    { code: 'en', label: 'English' },
    { code: 'ja', label: '日本語' },
    { code: 'ko', label: '한국어' },
    { code: 'zh-CN', label: '简体中文' },
    { code: 'zh-TW', label: '繁體中文' },
] as const;

export type AppLanguageCode = (typeof APP_LANGUAGES)[number]['code'];

/** 저장된 언어가 목록에 없으면(지원을 끝낸 언어) 영어로 표시한다. */
export function normalizeLanguageCode(code: string): AppLanguageCode {
    return APP_LANGUAGES.find((language) => language.code === code)?.code ?? 'en';
}
