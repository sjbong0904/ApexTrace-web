import type { CSSProperties } from 'react';
import { radius } from '../theme';

interface SkeletonProps {
    width?: CSSProperties['width'];
    height?: CSSProperties['height'];
    borderRadius?: CSSProperties['borderRadius'];
    style?: CSSProperties;
}

/** Placeholder for a value that has not arrived yet. Give it the size of the real element so nothing moves. */
export default function Skeleton({ width = '100%', height = '1em', borderRadius = radius.sm, style }: SkeletonProps) {
    return <span aria-hidden className="skeleton" style={{ width, height, borderRadius, ...style }} />;
}
