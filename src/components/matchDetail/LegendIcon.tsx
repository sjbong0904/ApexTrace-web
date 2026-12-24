import { useState } from 'react';
import { legendImage, ultimateImage } from '../../utils/imagePaths';

interface LegendIconProps {
    legend: string | null;
    isUltimate?: boolean;
    outlineColor?: string;
}

export default function LegendIcon({ legend, isUltimate, outlineColor }: LegendIconProps) {
    // The image cache replaces src with a blob or CDN URL, so track the requested asset separately.
    const [attempt, setAttempt] = useState(0);
    const ultimate = isUltimate ? ultimateImage(legend) : '';
    const portrait = legendImage(legend);
    const sources = [portrait];
    if (portrait !== legendImage()) sources.push(legendImage());
    if (ultimate) sources.unshift(ultimate);
    return (
        <img src={sources[attempt]} alt="" style={{ outlineColor }}
            onError={attempt + 1 < sources.length ? () => setAttempt(attempt + 1) : undefined} />
    );
}
