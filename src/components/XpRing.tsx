import { useId, type ReactNode } from 'react';
import { c } from '../theme';

interface XpRingProps {
    size: number;
    current: number;
    needed: number;
    label: string;
    children: ReactNode;
}

export default function XpRing({ size, current, needed, label, children }: XpRingProps) {
    const gradientId = useId();
    const outer = size + 14;
    const center = outer / 2;
    const radius = size / 2 + 5;
    const circumference = 2 * Math.PI * radius;
    const progress = needed > 0 ? Math.max(0, Math.min(1, current / needed)) : 0;

    return (
        <div style={{ position: 'relative', width: outer, height: outer, display: 'grid', placeItems: 'center' }}>
            {children}
            {needed > 0 && (
                <svg width={outer} height={outer} style={{ position: 'absolute', inset: 0 }}
                    role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={needed} aria-valuenow={current}>
                    <defs>
                        <linearGradient id={gradientId}>
                            <stop offset="0" stopColor="#f57535" />
                            <stop offset="0.55" stopColor="#e45f51" />
                            <stop offset="1" stopColor="#d9536a" />
                        </linearGradient>
                    </defs>
                    <g fill="none" strokeWidth={3}>
                        <circle cx={center} cy={center} r={radius} stroke={c.bgCardHover} />
                        <circle cx={center} cy={center} r={radius} stroke={`url(#${gradientId})`}
                            transform={`rotate(-90 ${center} ${center})`} strokeLinecap={progress ? 'round' : 'butt'}
                            strokeDasharray={circumference} strokeDashoffset={circumference * (1 - progress)}
                            style={{ transition: 'stroke-dashoffset 0.4s ease' }} />
                    </g>
                </svg>
            )}
        </div>
    );
}
