export type LegendRole = 'assault' | 'skirmisher' | 'recon' | 'controller' | 'support';

const LEGENDS_BY_ROLE: Record<LegendRole, string[]> = {
    assault: ['ballistic', 'bangalore', 'fuse', 'mad-maggie', 'revenant'],
    skirmisher: ['alter', 'ash', 'horizon', 'octane', 'pathfinder', 'wraith', 'axle'],
    recon: ['bloodhound', 'crypto', 'seer', 'sparrow', 'valkyrie', 'vantage'],
    controller: ['catalyst', 'caustic', 'rampart', 'wattson'],
    support: ['conduit', 'gibraltar', 'lifeline', 'loba', 'mirage', 'newcastle'],
};

const ROLES = Object.keys(LEGENDS_BY_ROLE) as LegendRole[];

export function legendRole(legendId: string): LegendRole | null {
    return ROLES.find(role => LEGENDS_BY_ROLE[role].includes(legendId)) ?? null;
}
