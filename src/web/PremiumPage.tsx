import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { LuCheck, LuCrown, LuLogIn, LuMonitor } from 'react-icons/lu';
import {
    annualSavingPercent,
    checkoutUrl,
    fetchPremiumPlans,
    fetchPremiumSession,
    PREMIUM_LOGIN_URL,
    signOut,
    type BillingPeriod,
    type PremiumPlan,
    type PremiumSession,
} from './premiumApi';
import './premiumPage.css';

const PAYMENT_HISTORY_URL = 'https://checkout.tebex.io/payment-history';
const CLOSED_SESSION: PremiumSession = { isOpen: false, user: null };

/** The Worker sends the result of a sign-in as `#/premium?login=...`. */
const readLoginResult = (): string | null => new URLSearchParams(window.location.hash.split('?')[1] ?? '').get('login');

/** What Premium adds, and where to subscribe: here with an Overwolf sign-in, or in the app. */
export default function PremiumPage() {
    const { t, i18n } = useTranslation();

    return (
        <div className="premium-page" lang={i18n.language}>
            <header className="premium-head">
                <div className="premium-mark"><LuCrown size={16} aria-hidden /> PREMIUM</div>
                <h1>{t('premiumUi.title', { defaultValue: 'Your gameplay and stats at a glance' })}</h1>
                <p>{t('premiumUi.subtitle', { defaultValue: 'Analyze your stats by map, legend, weapon and teammate' })}</p>
            </header>
            <SubscribeCard />
            <CompareTable />
        </div>
    );
}

function SubscribeCard() {
    const { t, i18n } = useTranslation();
    const [session, setSession] = useState<PremiumSession | null>(null);
    const [plans, setPlans] = useState<PremiumPlan[]>([]);
    const [period, setPeriod] = useState<BillingPeriod>('monthly');
    const [loginResult] = useState(readLoginResult);

    useEffect(() => {
        fetchPremiumSession().then(setSession).catch((error: unknown) => {
            console.warn('Premium session unavailable', error);
            setSession(CLOSED_SESSION);
        });
        fetchPremiumPlans().then(setPlans).catch((error: unknown) => console.warn('Premium prices unavailable', error));
    }, []);

    const monthly = plans.find((plan) => plan.period === 'monthly');
    const annual = plans.find((plan) => plan.period === 'annual');
    const plan = period === 'annual' ? annual : monthly;
    const saving = monthly && annual ? annualSavingPercent(monthly.price, annual.price) : null;
    const price = plan && new Intl.NumberFormat(i18n.language, { style: 'currency', currency: plan.currency, currencyDisplay: 'narrowSymbol' }).format(plan.price);

    const loginMessages: Record<string, string> = {
        failed: t('webPremium.loginFailed', { defaultValue: 'Couldn’t sign in with Overwolf. Please try again' }),
        cancelled: t('webPremium.loginCancelled', { defaultValue: 'Overwolf sign-in was cancelled' }),
        expired: t('webPremium.loginExpired', { defaultValue: 'Your sign-in has expired. Please sign in again' }),
    };
    const loginMessage = loginResult && !session?.user ? loginMessages[loginResult] : undefined;

    return (
        <section className="premium-card" aria-label={t('premium.purchase.cta', { defaultValue: 'Subscribe' })}>
            {annual && (
                <div className="premium-periods" role="group" aria-label={t('premium.purchase.period', { defaultValue: 'Billing period' })}>
                    <button type="button" aria-pressed={period === 'monthly'} onClick={() => setPeriod('monthly')}>
                        {t('premium.purchase.monthly', { defaultValue: 'Monthly' })}
                    </button>
                    <button type="button" aria-pressed={period === 'annual'} onClick={() => setPeriod('annual')}>
                        {t('premium.purchase.yearly', { defaultValue: 'Yearly' })}
                        {saving !== null && <span>-{saving}%</span>}
                    </button>
                </div>
            )}
            {price && (
                <div>
                    <div className="premium-price">
                        {period === 'annual'
                            ? t('premium.purchase.priceYear', { price, defaultValue: '{{price}} / year' })
                            : t('premium.purchase.price', { price, defaultValue: '{{price}} / month' })}
                    </div>
                    {plan.trialDays > 0 && (
                        <p className="premium-trial">{t('webPremium.trial', { days: plan.trialDays, defaultValue: '{{days}}-day free trial on your first subscription' })}</p>
                    )}
                </div>
            )}

            <div className="premium-app-only">
                <LuMonitor size={18} aria-hidden />
                <div>
                    <strong>{t('webPremium.appOnly', { defaultValue: 'Premium works only in the ApexTrace app on your PC' })}</strong>
                    <p>{t('webPremium.appOnlyHint', { defaultValue: 'Subscribing doesn’t unlock the locked features on this website.' })}</p>
                </div>
            </div>

            {loginMessage && <p className="premium-error" role="alert">{loginMessage}</p>}

            {session === null ? (
                <div className="premium-wait" aria-busy="true" />
            ) : !session.isOpen ? (
                <div className="premium-step">
                    <strong>{t('webPremium.inApp', { defaultValue: 'Subscribe in the app' })}</strong>
                    <p>{t('webPremium.inAppHint', { defaultValue: 'Open ApexTrace on your PC and select Subscribe in the Premium window.' })}</p>
                </div>
            ) : session.user === null ? (
                <div className="premium-step">
                    <a className="premium-cta" href={PREMIUM_LOGIN_URL}>
                        <LuLogIn size={16} aria-hidden />
                        {t('webPremium.signIn', { defaultValue: 'Sign in with Overwolf' })}
                    </a>
                    <p>{t('webPremium.signInHint', { defaultValue: 'Use the same Overwolf account as in the ApexTrace app. Premium is added to the account you sign in with.' })}</p>
                </div>
            ) : (
                <CheckoutStep name={session.user.name} period={period} onSignedOut={() => setSession({ ...session, user: null })} />
            )}

            <p className="premium-terms">
                {t('webPremium.billing', { defaultValue: 'Renews automatically until you cancel. Payments are handled by Tebex.' })}{' '}
                <a href={PAYMENT_HISTORY_URL} target="_blank" rel="noopener noreferrer">{t('premium.manage.open', { defaultValue: 'Payment history and cancellation' })}</a>
            </p>
        </section>
    );
}

function CheckoutStep({ name, period, onSignedOut }: { name: string | null; period: BillingPeriod; onSignedOut: () => void }) {
    const { t } = useTranslation();
    const [isConfirmed, setIsConfirmed] = useState(false);
    const label = t('premium.purchase.cta', { defaultValue: 'Subscribe' });

    return (
        <div className="premium-step">
            <div className="premium-account">
                <div>
                    <span>{t('webPremium.account', { defaultValue: 'Overwolf account' })}</span>
                    <strong>{name ?? t('webPremium.signedIn', { defaultValue: 'Signed in' })}</strong>
                </div>
                <button
                    type="button"
                    onClick={() => void signOut().then(onSignedOut).catch((error: unknown) => console.error('Sign-out failed', error))}
                >
                    {t('webPremium.signOut', { defaultValue: 'Sign out' })}
                </button>
            </div>
            {/* Tebex does not block a second subscription, and the website cannot look one up. */}
            <label className="premium-confirm">
                <input type="checkbox" checked={isConfirmed} onChange={(event) => setIsConfirmed(event.target.checked)} />
                <span>
                    {t('webPremium.noSubscription', { defaultValue: 'This account has no active Premium subscription' })}
                    <small>{t('webPremium.noSubscriptionHint', { defaultValue: 'A second subscription is charged separately. You can check yours in the app settings.' })}</small>
                </span>
            </label>
            {isConfirmed
                ? <a className="premium-cta" href={checkoutUrl(period)}>{label}</a>
                : <button type="button" className="premium-cta" disabled>{label}</button>}
            <p>{t('webPremium.afterCheckout', { defaultValue: 'Premium turns on in the app after checkout. If it doesn’t, restart the app.' })}</p>
        </div>
    );
}

/** The same rows as the app's Premium window. */
function CompareTable() {
    const { t } = useTranslation();
    const none = t('premiumUi.notIncluded', { defaultValue: 'Not included' });
    const full = t('premium.compare.full', { defaultValue: 'Full' });
    const rows: Array<[label: string, free: string | true, premium: string | true]> = [
        [t('premiumUi.compareMaps', { defaultValue: 'Compare stats by map' }), none, full],
        [t('premiumUi.compareLegends', { defaultValue: 'Compare stats by legend' }), none, full],
        [t('premiumUi.compareWeapons', { defaultValue: 'Compare stats by weapon' }), none, full],
        [t('premiumUi.compareTeammates', { defaultValue: 'Compare stats by teammate' }), none, full],
        [t('premiumUi.rowReplay', { defaultValue: 'Match replay with ring and movement' }), t('premium.compare.oncePerDay', { defaultValue: 'Once a day' }), t('premium.compare.unlimited', { defaultValue: 'Unlimited' })],
        [t('premium.compare.rowAds', { defaultValue: 'Ads' }), t('premium.compare.adsOn', { defaultValue: 'Shown' }), t('premium.compare.adsOff', { defaultValue: 'None' })],
        [t('premiumUi.rowMatch', { defaultValue: 'Match records, damage, kills, loadout, combat log' }), true, true],
        [t('premiumUi.rowMap', { defaultValue: 'Route and death spot on the map' }), true, true],
        [t('premium.compare.rowShare', { defaultValue: 'Share card' }), true, true],
        [t('premiumUi.rowOverview', { defaultValue: 'Stats overview, last 20 games trend' }), true, true],
        [t('premiumUi.rowHistory', { defaultValue: 'Season and career totals, past ranked seasons' }), true, true],
    ];
    const cell = (value: string | true) => (value === true ? <LuCheck size={16} aria-label="✓" /> : value);

    return (
        <div className="premium-compare">
            <table>
                <thead>
                    <tr>
                        <th scope="col">{t('webPremium.appFeatures', { defaultValue: 'In the ApexTrace app' })}</th>
                        <th scope="col">{t('premium.compare.free', { defaultValue: 'Free' })}</th>
                        <th scope="col">Premium</th>
                    </tr>
                </thead>
                <tbody>
                    {rows.map(([label, free, premium]) => (
                        <tr key={label}>
                            <th scope="row">{label}</th>
                            <td>{cell(free)}</td>
                            <td>{cell(premium)}</td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
}
