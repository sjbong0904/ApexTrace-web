import { ApiError, apiGet } from '../api/client';
import type { MetaVersions } from '../api/types';
import { createCodeTable, type CodeTable } from '../utils/matchCodec';
import { readValue, STORES, writeValue } from './db';

export type MetaResource = 'seasons' | 'weapons' | 'constants' | 'codes';
type Cached<T> = { v: number; value: T };
type Manifest = { checkedAt: number; versions: MetaVersions };
type CodeRows = [string, number, string][];
const META_TTL_MS = 5 * 60_000;
const META_KEY = 'meta';
let pending: Promise<MetaVersions | null> | undefined;

async function checkVersions(): Promise<MetaVersions | null> {
    const cached = await readValue<Manifest>(STORES.kv, META_KEY);
    if (cached && Date.now() - cached.checkedAt < META_TTL_MS) return cached.versions;
    try {
        const versions = await apiGet<MetaVersions>('/meta');
        await writeValue(STORES.kv, { versions, checkedAt: Date.now() }, META_KEY);
        return versions;
    } catch (error) {
        if (!(error instanceof ApiError)) throw error;
        console.warn('Using cached metadata', error);
        return cached?.versions ?? null;
    }
}

async function refreshVersions(): Promise<MetaVersions | null> {
    const locks = globalThis.navigator?.locks;
    return locks ? locks.request('apextrace-meta', checkVersions) : checkVersions();
}

export function refreshMeta(): Promise<MetaVersions | null> {
    pending ??= refreshVersions().finally(() => { pending = undefined; });
    return pending;
}

async function fetchResource<T>(path: string, field: string, version: number): Promise<T> {
    const load = (v: number) => apiGet<{ v: number } & Record<string, T>>(`/meta/${path}?v=${v}`);
    const response = await load(version).catch((error: unknown) => {
        if (!(error instanceof ApiError) || error.status !== 409 || error.current == null) throw error;
        return load(error.current);
    });
    const value = response[field];
    await writeValue(STORES.kv, { v: response.v, value }, path);
    return value;
}

async function resource<T>(path: string, field: string, version?: number): Promise<T | null> {
    const cached = await readValue<Cached<T>>(STORES.kv, path);
    if (version == null || (cached && cached.v >= version)) return cached?.value ?? null;
    try {
        return await fetchResource<T>(path, field, version);
    } catch (error) {
        if (!(error instanceof ApiError)) throw error;
        console.warn(`Using cached ${path}`, error);
        return cached?.value ?? null;
    }
}

export async function getMeta<T>(resourceName: MetaResource): Promise<T | null> {
    const versions = await refreshMeta();
    return resource(resourceName, resourceName, versions?.[resourceName]);
}

export async function getLanguage(lang: string): Promise<Record<string, unknown> | null> {
    const versions = await refreshMeta();
    return resource(`languages/${encodeURIComponent(lang)}`, 'strings', versions?.languages[lang]);
}

export async function cachedCodes() {
    const cached = await readValue<Cached<CodeRows>>(STORES.kv, 'codes');
    return { version: cached?.v, codes: toTable(cached?.value ?? []) };
}

function toTable(rows: CodeRows): CodeTable {
    return createCodeTable(rows.map(([kind, code, name]) => ({ kind, code, name })));
}

export async function refreshCodes(version: number): Promise<CodeTable> {
    return toTable(await fetchResource<CodeRows>('codes', 'codes', version));
}

export async function ensureCodes(minVersion: number): Promise<CodeTable> {
    const { version, codes } = await cachedCodes();
    return version != null && version >= minVersion ? codes : refreshCodes(minVersion);
}
