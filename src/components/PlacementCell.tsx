import { c, font, fs, radius } from '../theme';
import { placementBand } from '../utils/helpers';

interface PlacementCellProps {
    place: number | null;
    size: number;
    incomplete?: boolean;
    title?: string;
}

const bands = {
    first: { background: c.placeFirstBg, color: c.placeFirstText },
    top: { background: c.placeTopBg, color: c.placeTopText, boxShadow: `inset 0 -2px 0 ${c.placeTopLine}` },
    mid: { background: c.placeMidBg, color: c.placeMidText, boxShadow: `inset 0 -2px 0 ${c.placeMidLine}` },
    low: { background: c.placeLowBg, color: c.placeLowText },
};

export default function PlacementCell({ place, size, incomplete, title }: PlacementCellProps) {
    const band = !incomplete && place != null && place > 0 ? placementBand(place) : null;
    return (
        <div title={title} style={{
            display: 'grid', placeItems: 'center', width: size, height: size, flexShrink: 0,
            boxSizing: 'border-box', borderRadius: radius.xs, fontFamily: font.num,
            fontWeight: 700, fontVariantNumeric: 'tabular-nums',
            fontSize: size >= 44 ? 19 : size >= 34 ? fs.titleSm : fs.bodyLg,
            ...(band ? bands[band] : { border: `1px dashed ${c.borderLight}`, color: c.textFaint }),
            clipPath: band === 'first'
                ? 'polygon(0 0, 100% 0, 100% 78%, 78% 100%, 0 100%)'
                : undefined,
        }}>
            {band ? place : '-'}
        </div>
    );
}
