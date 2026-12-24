import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import Skeleton from '../components/Skeleton';
import { radius } from '../theme';
import './matchList.css';

const SKELETON_ROWS = 5;
/** The row in matchCard.css plus the card's 1px border on each side. */
const SKELETON_ROW_HEIGHT_PX = 70;

export const MatchListSkeleton = () => {
    const { t } = useTranslation();
    return (
        <div className="match-list" aria-busy aria-label={t('search.loadingProfile')}>
            {Array.from({ length: SKELETON_ROWS }, (_, i) => (
                <Skeleton key={i} height={SKELETON_ROW_HEIGHT_PX} borderRadius={radius.md} />
            ))}
        </div>
    );
};

export const MatchListEmpty = ({ children }: { children: ReactNode }) => (
    <div className="match-list-empty">{children}</div>
);

interface MatchPagerProps {
    page: number;
    totalPages: number;
    onChange: (page: number) => void;
}

export const MatchPager = ({ page, totalPages, onChange }: MatchPagerProps) => {
    const { t } = useTranslation();
    const isFirst = page === 1;
    return (
        <nav className="match-pager">
            <button type="button" disabled={isFirst} onClick={() => onChange(1)}>
                {t('controls.first', { defaultValue: '« First' })}
            </button>
            <button type="button" disabled={isFirst} onClick={() => onChange(page - 1)}>
                {t('controls.prev', { defaultValue: 'Prev' })}
            </button>
            <span>{page} / {totalPages}</span>
            <button type="button" disabled={page === totalPages} onClick={() => onChange(page + 1)}>
                {t('controls.next', { defaultValue: 'Next' })}
            </button>
        </nav>
    );
};
