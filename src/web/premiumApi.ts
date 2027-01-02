export type BillingPeriod = 'monthly' | 'annual';

export interface PremiumPlan {
    period: BillingPeriod;
    price: number;
    currency: string;
    trialDays: number;
}

export interface PremiumSession {
    /** False while the website does not sell Premium; the app always does. */
    isOpen: boolean;
    user: { name: string | null } | null;
}

export const PREMIUM_LOGIN_URL = '/premium/login';
export const checkoutUrl = (period: BillingPeriod): string => `/premium/checkout?period=${period}`;

const getJson = async <T>(path: string): Promise<T> => {
    const response = await fetch(path);
    if (!response.ok) throw new Error(`${path} failed: HTTP ${response.status}`);
    return response.json() as Promise<T>;
};

export const fetchPremiumSession = (): Promise<PremiumSession> => getJson('/premium/session');

export const fetchPremiumPlans = async (): Promise<PremiumPlan[]> =>
    (await getJson<{ plans: PremiumPlan[] }>('/premium/plans')).plans;

export const signOut = async (): Promise<void> => {
    const response = await fetch('/premium/logout', { method: 'POST' });
    if (!response.ok) throw new Error(`Sign-out failed: HTTP ${response.status}`);
};

/** Rounded down, so the page never promises more than the price gives. Null when a year saves nothing. */
export const annualSavingPercent = (monthly: number, annual: number): number | null => {
    const percent = Math.floor((1 - annual / (monthly * 12)) * 100);
    return percent > 0 ? percent : null;
};
