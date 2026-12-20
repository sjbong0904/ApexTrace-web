import type { Match, RingRound, WeaponTimelineEntry } from '../types';

export type CodeEntry = { kind: string; code: number; name: string };

export type CodeTable = {
    name(kind: string, code: number): string | null;
};

export function createCodeTable(entries: CodeEntry[]): CodeTable {
    const byKind = new Map<string, Map<number, string>>();
    for (const entry of entries) {
        let byCode = byKind.get(entry.kind);
        if (byCode === undefined) {
            byCode = new Map();
            byKind.set(entry.kind, byCode);
        }
        byCode.set(entry.code, entry.name);
    }
    return {
        name(kind, code) {
            if (code === 0) return null;
            return byKind.get(kind)?.get(code) ?? null;
        },
    };
}

export const EVENT_TYPES = ['kill', 'death', 'knockdown', 'assist', 'damage', 'revive', 'respawn'] as const;

export const WEAPON_ACTIONS = ['pickup', 'drop', 'swap', 'equip', 'loadout_change', 'unknown'] as const;

function nameFromIndex(names: readonly string[], index: number): string | null {
    if (index === -1) return 'Unknown';
    if (index === -2) return '';
    if (index === -3) return null;
    return names[index];
}

function runningTimes(dt: readonly number[], t0: number): number[] {
    const times: number[] = [];
    let t = t0;
    for (let i = 0; i < dt.length; i++) {
        t += dt[i];
        times.push(t);
    }
    return times;
}

function expandChanges(
    length: number,
    changes: ReadonlyArray<readonly [number, unknown]> | undefined,
    map: (value: unknown) => unknown,
): unknown[] {
    const values = new Array<unknown>(length);
    let current: unknown;
    let cursor = 0;
    const list = changes ?? [];
    for (let i = 0; i < length; i++) {
        if (cursor < list.length && list[cursor][0] === i) {
            current = map(list[cursor][1]);
            cursor += 1;
        }
        values[i] = current;
    }
    return values;
}

type RawRow = {
    uid: string | null;
    match_id: unknown;
    start_time: number;
    dur_ms: number | null;
    mode: number;
    map: number;
    legend: number;
    player_name: string | null;
    placement: Match['placement'];
    kills: number | null;
    assists: number | null;
    knocks: number | null;
    deaths: number | null;
    damage: number | null;
    damage_hits: number | null;
    grenade_damage: number;
    squad_kills: number;
    ultimates_used: number;
    headshots: number;
    rank_score: number;
    rank_start: number | null;
    rank_name: number;
    rp_change: number;
    rp_processed: unknown;
    primary_w: number;
    secondary_w: number;
    s: string | null;
};

type WeaponTuple = [number, number, number, number, number, number, number, number];

function objectFromCols(cols: string[], values: unknown[]): Record<string, unknown> {
    const row: Record<string, unknown> = {};
    for (let i = 0; i < cols.length; i++) row[cols[i]] = values[i];
    return row;
}

function arrayPart(parts: unknown, index: number): unknown[] {
    const value = (parts as unknown[])[index];
    return Array.isArray(value) ? value : [];
}

export function decodeMatchRow(cols: string[], row: unknown[], codes: CodeTable): Match {
    const raw = objectFromCols(cols, row) as RawRow;
    const parsed: unknown = raw.s == null ? [] : JSON.parse(raw.s);
    const s0 = arrayPart(parsed, 0);
    const s1 = arrayPart(parsed, 1);
    const s2 = arrayPart(parsed, 2);
    const s3 = arrayPart(parsed, 3);

    const weaponCombat: NonNullable<Match['weaponCombat']> = {};
    const weaponThreats: NonNullable<Match['weaponThreats']> = {};
    for (const item of s0) {
        const [code, kills, assists, holdDs, deathsMilli, qualify, threatKills, threatKnocks] = item as WeaponTuple;
        const weapon = codes.name('weapon', code);
        if (qualify !== -1 && weapon != null) {
            weaponCombat[weapon] = {
                holdMs: holdDs * 100,
                kills,
                deaths: deathsMilli / 1000,
                assists,
                qualify: qualify === 1,
            };
        }
        if (weapon != null && (threatKills > 0 || threatKnocks > 0)) {
            weaponThreats[weapon] = { kills: threatKills, knockdowns: threatKnocks };
        }
    }

    const teamStats: Match['teamStats'] = s1.map((item) => {
        const cells = item as unknown[];
        const kills = cells[3] as number | null;
        const entry: Match['teamStats'][number] = {
            uid: cells[0] as string | null,
            name: cells[1] as string,
            legend: codes.name('legend', cells[2] as number) as string,
        };
        if (kills !== null) entry.kills = kills;
        return entry;
    });

    const teammateKills: NonNullable<Match['teammateKills']> = {};
    for (const item of s1) {
        const cells = item as unknown[];
        if (cells[4] !== null) teammateKills[cells[1] as string] = cells[4] as number;
    }
    for (const item of s3) {
        const cells = item as unknown[];
        teammateKills[cells[0] as string] = cells[1] as number;
    }

    const match: Match = {
        matchId: String(raw.match_id),
        platformId: raw.uid,
        playerName: (raw.player_name ?? null) as string,
        mode: codes.name('mode', raw.mode) ?? 'Unknown',
        map: codes.name('map', raw.map) ?? 'Unknown',
        legend: codes.name('legend', raw.legend),
        placement: raw.placement,
        kills: raw.kills,
        assists: raw.assists,
        deaths: raw.deaths,
        knocks: raw.knocks,
        damage: raw.damage,
        squadKills: raw.squad_kills,
        ultimatesUsed: raw.ultimates_used,
        headshots: raw.headshots,
        grenadeDamage: raw.grenade_damage,
        damageHits: raw.damage_hits,
        rank: {
            name: codes.name('rank', raw.rank_name) as string,
            score: raw.rank_start ?? 0,
            startScore: raw.rank_start ?? 0,
        },
        rpChange: raw.rp_change,
        rpProcessed: Boolean(raw.rp_processed),
        rankScore: raw.rank_score,
        startTime: raw.start_time,
        endTime: raw.dur_ms == null ? 0 : raw.start_time + raw.dur_ms,
        loadout: {
            primary: codes.name('weapon', raw.primary_w),
            secondary: codes.name('weapon', raw.secondary_w),
        },
        weaponCombat,
        weaponThreats,
        path: [],
        ringRounds: [],
        weaponTimeline: [],
        events: [],
        teamStats,
        teammateKills,
        missingSignals: s2.length > 0 ? s2.map((code) => codes.name('signal', code as number) as string) : undefined,
        _detailLoaded: false,
    };
    return match;
}

type ChangeList = Array<[number, number]>;

type PathDetail = {
    dt: number[];
    x: number[];
    y: number[];
    p?: ChangeList;
    s?: ChangeList;
};

type EvDetail = {
    dt: number[];
    ty: number[];
    a: number[];
    v: number[];
    w: number[];
    f?: Array<[number, number]>;
    d?: Array<[number, string]>;
};

type WtDetail = {
    dt: number[];
    ac: number[];
    p: number[];
    s: number[];
    pp: number[];
    ps: number[];
};

type RingSamplePack = {
    dt?: number[];
    x: number[];
    y: number[];
    r: number[];
    d?: Array<[number, number]>;
};

type RingRow = [
    number,
    number | null,
    number | null,
    number | null,
    number | null,
    number | null,
    number | null,
    number,
    [number, number] | null,
];

type RingDetail = {
    u?: number;
    r?: RingRow[];
    smp?: RingSamplePack[];
};

type MatchDetail = {
    t0: number;
    names?: string[];
    path?: PathDetail;
    ev?: EvDetail;
    it?: { n: string[]; dt: number[]; i: number[] };
    wt?: WtDetail;
    ring?: RingDetail;
};

type DecodedEvent = {
    type: (typeof EVENT_TYPES)[number];
    timestamp: number;
    attacker: string | null;
    victim: string | null;
    weapon?: string | null;
    desc?: string;
    _attackerEstimated?: true;
    _victimEstimated?: true;
    _backfill?: true;
};

type DetailResult = Pick<Match, 'events' | 'itemUses' | 'path' | 'weaponTimeline' | 'ringRounds' | 'ringUnitsPerMeter' | '_detailLoaded'>;

export function decodeMatchDetail(detail: unknown, codes: CodeTable): DetailResult {
    const src = detail as MatchDetail;
    const t0 = src.t0;
    const names = Array.isArray(src.names) ? src.names : [];
    const out: DetailResult = {
        events: [],
        path: [],
        weaponTimeline: [],
        ringRounds: [],
        _detailLoaded: true,
    };

    if (src.path) {
        const path = src.path;
        const dt = path.dt;
        const times = runningTimes(dt, t0);
        const phases = expandChanges(dt.length, path.p, (code) => codes.name('phase', code as number));
        const segments = expandChanges(dt.length, path.s, (value) => value);
        out.path = times.map((t, i) => ({
            t,
            x: path.x[i],
            y: path.y[i],
            p: phases[i] as string,
            s: segments[i] as number,
        }));
    }

    if (src.ev) {
        const ev = src.ev;
        const times = runningTimes(ev.dt, t0);
        const flagAt = new Map((ev.f ?? []).map(([i, flags]) => [i, flags]));
        const descAt = new Map((ev.d ?? []).map(([i, desc]) => [i, desc]));
        const events: DecodedEvent[] = times.map((timestamp, i) => {
            const event: DecodedEvent = {
                type: EVENT_TYPES[ev.ty[i]],
                timestamp,
                attacker: nameFromIndex(names, ev.a[i]),
                victim: nameFromIndex(names, ev.v[i]),
            };
            if (ev.w[i] !== -1) event.weapon = codes.name('weapon', ev.w[i]);
            if (descAt.has(i)) event.desc = descAt.get(i);
            const flags = flagAt.get(i) ?? 0;
            if (flags & 1) event._attackerEstimated = true;
            if (flags & 2) event._victimEstimated = true;
            if (flags & 4) event._backfill = true;
            return event;
        });
        out.events = events as unknown as Match['events'];
    }

    if (src.it) {
        const { n, dt, i } = src.it;
        out.itemUses = runningTimes(dt, t0).map((t, index) => ({ t, id: n[i[index]] }));
    }

    if (src.wt) {
        const wt = src.wt;
        const times = runningTimes(wt.dt, t0);
        out.weaponTimeline = times.map((timestamp, i) => {
            const entry: WeaponTimelineEntry = {
                timestamp,
                action: WEAPON_ACTIONS[wt.ac[i]],
            };
            const assign = (key: 'primary' | 'secondary' | 'previousPrimary' | 'previousSecondary', code: number) => {
                if (code !== -1) entry[key] = codes.name('weapon', code);
            };
            assign('primary', wt.p[i]);
            assign('secondary', wt.s[i]);
            assign('previousPrimary', wt.pp[i]);
            assign('previousSecondary', wt.ps[i]);
            return entry;
        });
    }

    if (src.ring) {
        const ring = src.ring;
        if (ring.u !== undefined) out.ringUnitsPerMeter = ring.u;
        const rows = ring.r ?? [];
        const smp = ring.smp ?? [];
        out.ringRounds = rows.map((row, k) => {
            const [round, startDt, endDt, nx, ny, nr, revealedDt, flags, gepCenterRaw] = row;
            const entry: RingRound = {
                round,
                revealedAt: revealedDt === null ? null : t0 + revealedDt,
                nextRingCenterX: flags & 4 ? null : nx,
                nextRingCenterY: ny,
                nextRingRadius: nr,
            };
            if (startDt !== null) entry.startTime = t0 + startDt;
            if (endDt !== null) entry.endTime = t0 + endDt;
            if ((flags & 8) === 0) entry.revealedWhileDead = Boolean(flags & 1);
            if (flags & 2) entry.centerSource = 'active_end';
            if (gepCenterRaw !== null) entry.gepCenterRaw = gepCenterRaw;
            const samples = smp[k] ?? { dt: [], x: [], y: [], r: [], d: [] };
            const dAt = new Map((samples.d ?? []).map(([i, value]) => [i, value]));
            const times = runningTimes(samples.dt ?? [], t0);
            entry.activeSamples = times.map((t, i) => ({
                t,
                x: samples.x[i],
                y: samples.y[i],
                r: samples.r[i],
                d: (dAt.has(i) ? dAt.get(i) : 0) as 0 | 1,
            }));
            return entry;
        });
    }

    return out;
}
