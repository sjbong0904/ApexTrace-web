import { apiGet } from '../api/client';
import type { MatchPage } from '../api/types';
import type { Match } from '../types';
import { decodeMatchDetail, decodeMatchRow, type CodeTable } from '../utils/matchCodec';
import { mergeStoredDetail } from '../utils/matchDetail';
import { isEventMode, isSupportedMode } from '../utils/matchMode';
import { normalizeMatchForFrontend } from '../utils/matchNormalizer';
import { committed, openDb, readValue, resultOf, STORES, writeValue } from './db';
import { cachedCodes, ensureCodes, refreshCodes } from './metaStore';

export type MatchRange = { from: number; to: number | null };
type MatchKey = { uid: string; matchId: string };
type StoredRow = MatchKey & { startTime: number; cols: string[]; row: unknown[] };
type StoredDetail = MatchKey & { v: number; raw: unknown };
type SyncState = { cursor: string | null; syncedAt: number | null };
type SyncResult = { changed: boolean };

const SYNC_INTERVAL_MS = 30_000;
const pending = new Map<string, Promise<SyncResult>>();
const matchesPath = (uid: string) => `/players/${encodeURIComponent(uid)}/matches`;

function trackingTable(codes: CodeTable) {
    const table = {
        hasMissing: false,
        name(kind: string, code: number) {
            const value = codes.name(kind, code);
            if (value != null || !(code > 0)) return value;
            table.hasMissing = true;
            return 'Unknown';
        },
    };
    return table;
}

async function checkCodes(page: MatchPage, refreshedVersion: number | null): Promise<number | null> {
    if (!page.rows.length || page.codesV === refreshedVersion) return refreshedVersion;
    const { version, codes } = await cachedCodes();
    if (version == null || version < page.codesV) {
        await ensureCodes(page.codesV);
        return page.codesV;
    }
    // A stale table can have the advertised version. Check nested weapon/team codes too.
    const table = trackingTable(codes);
    for (const row of page.rows) {
        decodeMatchRow(page.cols, row, table);
        if (table.hasMissing) {
            await refreshCodes(version);
            return page.codesV;
        }
    }
    return refreshedVersion;
}

async function savePage(uid: string, scope: string, page: MatchPage) {
    const { cols, rows, deleted, nextCursor, hasMore } = page;
    const idIndex = cols.indexOf('match_id');
    const timeIndex = cols.indexOf('start_time');
    const records = rows.map(row => {
        const matchId = row[idIndex];
        const startTime = row[timeIndex];
        if (matchId == null || typeof startTime !== 'number') throw new Error('Invalid match key');
        return { uid, matchId: String(matchId), startTime, cols, row };
    });
    const db = await openDb();
    const tx = db.transaction([STORES.rows, STORES.details, STORES.scopes], 'readwrite');
    const store = tx.objectStore(STORES.rows);
    for (const record of records) store.put(record);
    for (const id of deleted) {
        store.delete([uid, id]);
        tx.objectStore(STORES.details).delete([uid, id]);
    }
    tx.objectStore(STORES.scopes).put({ uid, scope, cursor: nextCursor, syncedAt: hasMore ? null : Date.now() });
    await committed(tx);
}

async function syncRange(uid: string, range: MatchRange, scope: string, force: boolean): Promise<SyncResult> {
    const state = await readValue<SyncState>(STORES.scopes, [uid, scope]);
    if (!force && state?.syncedAt != null && Date.now() - state.syncedAt < SYNC_INTERVAL_MS) {
        return { changed: false };
    }
    const params = new URLSearchParams({ from: String(range.from) });
    if (range.to != null) params.set('to', String(range.to));
    if (state?.cursor) params.set('since', state.cursor);
    let changed = false;
    let refreshedVersion: number | null = null;
    while (true) {
        const page = await apiGet<MatchPage>(`${matchesPath(uid)}?${params}`);
        if (page.hasMore && (!page.nextCursor || page.nextCursor === params.get('since'))) {
            throw new Error('Match cursor did not advance');
        }
        refreshedVersion = await checkCodes(page, refreshedVersion);
        await savePage(uid, scope, page);
        changed ||= page.rows.length > 0 || page.deleted.length > 0;
        if (!page.hasMore) return { changed };
        params.set('since', page.nextCursor!);
    }
}

export function syncMatches(uid: string, range: MatchRange, opts?: { force?: boolean }): Promise<SyncResult> {
    const scope = `${range.from}:${range.to ?? ''}`;
    const key = `${uid}:${scope}`;
    const existing = pending.get(key);
    if (existing) return existing;
    const task = syncRange(uid, range, scope, !!opts?.force).finally(() => pending.delete(key));
    pending.set(key, task);
    return task;
}

function summary(record: StoredRow, codes: CodeTable): Match | null {
    const source = decodeMatchRow(record.cols, record.row, codes);
    const match = normalizeMatchForFrontend(source);
    if (!match) return null;
    match.platformId = record.uid;
    // Normalization maps the literal Unknown to null. Preserve unresolved nonzero codes.
    if (source.legend === 'Unknown') match.legend = 'Unknown';
    if (source.loadout.primary === 'Unknown') match.loadout.primary = 'Unknown';
    if (source.loadout.secondary === 'Unknown') match.loadout.secondary = 'Unknown';
    return match;
}

async function toMatches(records: StoredRow[]): Promise<Match[]> {
    const table = trackingTable((await cachedCodes()).codes);
    return records.flatMap((record) => {
        const match = summary(record, table);
        return match && (isSupportedMode(match.mode) || isEventMode(match.mode)) ? [match] : [];
    });
}

/** Stored matches of one range, newest first. */
export async function readMatches(uid: string, range: MatchRange): Promise<Match[]> {
    const bounds = IDBKeyRange.bound([uid, range.from], [uid, range.to ?? Infinity], false, true);
    const store = (await openDb()).transaction(STORES.rows).objectStore(STORES.rows);
    const records = await resultOf<StoredRow[]>(store.index('startTime').getAll(bounds));
    return toMatches(records.reverse());
}

async function readNewest(uid: string, limit: number): Promise<{ matches: Match[]; isAll: boolean }> {
    const store = (await openDb()).transaction(STORES.rows).objectStore(STORES.rows);
    const records: StoredRow[] = [];
    const request = store.index('startTime')
        .openCursor(IDBKeyRange.bound([uid], [uid, []]), 'prev');
    await new Promise<void>((resolve, reject) => {
        request.onerror = () => reject(request.error);
        request.onsuccess = () => {
            const cursor = request.result;
            if (cursor) records.push(cursor.value);
            if (cursor && records.length < limit) cursor.continue();
            else resolve();
        };
    });
    return { matches: await toMatches(records), isAll: records.length < limit };
}

/** Newest stored matches whatever the season, without event modes. */
export async function readRecentMatches(uid: string, limit: number): Promise<Match[]> {
    // Reading more rows than needed keeps the count up after a run of event matches.
    for (let readLimit = limit; ; readLimit *= 4) {
        const newest = await readNewest(uid, readLimit);
        const matches = newest.matches.filter((match) => isSupportedMode(match.mode));
        if (matches.length >= limit || newest.isAll) return matches.slice(0, limit);
    }
}

function mergeRawDetail(match: Match, raw: unknown, codes: CodeTable): Match {
    const decoded = decodeMatchDetail(raw, codes);
    const normalized = normalizeMatchForFrontend({ ...match, ...decoded });
    if (!normalized) throw new Error('Invalid match detail');
    return mergeStoredDetail(match, normalized);
}

/** Summary plus the events, path and loadout history of one match. A detail is downloaded once per version. */
export async function loadMatchDetail(uid: string, matchId: string): Promise<Match | null> {
    const key = [uid, matchId];
    const [record, stored, { codes, version }] = await Promise.all([
        readValue<StoredRow>(STORES.rows, key),
        readValue<StoredDetail>(STORES.details, key),
        cachedCodes(),
    ]);
    const match = record && summary(record, trackingTable(codes));
    if (!match) return null;
    const v = Number(record.row[record.cols.indexOf('detail_v')]);
    if (stored?.v === v) return mergeRawDetail(match, stored.raw, trackingTable(codes));
    if (!(v > 0)) return null;
    const raw = await apiGet(`${matchesPath(uid)}/${encodeURIComponent(matchId)}/detail?v=${v}`);
    const table = trackingTable(codes);
    let merged = mergeRawDetail(match, raw, table);
    if (table.hasMissing) merged = mergeRawDetail(match, raw, trackingTable(await refreshCodes(version ?? 0)));
    await writeValue(STORES.details, { uid, matchId, v, raw });
    return merged;
}
