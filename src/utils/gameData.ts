export const COLORS = {
    CHART: ['#db4545', '#ff9f43', '#54a0ff', '#5f27cd', '#1dd1a1', '#c8d6e5'],
    NEON_RED: "#ff4757",
    NEON_ORANGE: "#e67e22",
};

export const AMMO_COLORS: Record<string, string> = {
    'Light': '#ffb157', 'Heavy': '#48e0a6', 'Energy': '#bbdf39',
    'Sniper': '#5b9af7', 'Shotgun': '#da292a', 'Mythic': '#D73055', 'Arrows': '#ddb739'
};

export const LEGENDS_LIST = [
    "bangalore", "fuse", "ash", "mad-maggie", "ballistic", "pathfinder", "wraith", "octane", "revenant", "horizon", "alter", "axle",
    "bloodhound", "crypto", "valkyrie", "seer", "vantage", "sparrow", "gibraltar", "lifeline", "mirage", "loba", "newcastle",
    "conduit", "caustic", "wattson", "rampart", "catalyst"
];

export const SHORT_WEAPON_NAMES: ReadonlyMap<string, string> = new Map(Object.entries({
    'mozambique-akimbo': 'MOZAMBIQUE AKIMBO',
    'p2020-akimbo': 'P2020 AKIMBO',
    'wingman-akimbo': 'WINGMAN AKIMBO',
    'mozambique-cp': 'MOZAMBIQUE AKIMBO',
    'r-301': 'R-301',
    car: 'C.A.R.',
    'car-cp': 'C.A.R.',
    'g7-scout': 'G7 SCOUT',
    'g7-scout-cp': 'G7 SCOUT',
    hemlok: 'HEMLOK',
    'hemlok-elite': 'HEMLOK',
    'r-99': 'R-99',
    flatline: 'FLATLINE',
    nemesis: 'NEMESIS',
    havoc: 'HAVOC',
    alternator: 'ALTERNATOR',
    prowler: 'PROWLER',
    volt: 'VOLT',
    devotion: 'DEVOTION',
    'l-star': 'L-STAR',
    'l-star-cp': 'L-STAR',
    spitfire: 'SPITFIRE',
    rampage: 'RAMPAGE',
    '30-30': '30-30',
    'triple-take': 'TRIPLE TAKE',
    longbow: 'LONGBOW',
    bocek: 'BOCEK',
    'charge-rifle': 'CHARGE RIFLE',
    sentinel: 'SENTINEL',
    wingman: 'WINGMAN',
    'eva-8': 'EVA-8',
    mastiff: 'MASTIFF',
    peacekeeper: 'PEACEKEEPER',
    mozambique: 'MOZAMBIQUE',
    p2020: 'P2020',
    'p2020-cp': 'P2020',
    're-45': 'RE-45',
    kraber: 'KRABER',
    'snipers-mark': "SNIPER'S MARK",
}));
