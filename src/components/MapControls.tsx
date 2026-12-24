import { FaCheck, FaCompress, FaExpand, FaMinus, FaPlus } from 'react-icons/fa';
import { useTranslation } from 'react-i18next';
import { MAP_MAX_ZOOM, MAP_MIN_ZOOM } from '../utils/mapView';
import './mapControls.css';

interface MapControlsProps {
    hasRings: boolean;
    isRingsOn: boolean;
    scale: number;
    isFullscreen: boolean;
    onToggleRings: () => void;
    onZoomIn: () => void;
    onZoomOut: () => void;
    onResetZoom: () => void;
    onToggleFullscreen: () => void;
}

const formatZoom = (scale: number) => `${scale < 10 ? scale.toFixed(1) : Math.round(scale)}×`;

const MapControls = ({
    hasRings, isRingsOn, scale, isFullscreen,
    onToggleRings, onZoomIn, onZoomOut, onResetZoom, onToggleFullscreen,
}: MapControlsProps) => {
    const { t } = useTranslation();
    const zoomInLabel = t('map.zoomIn', { defaultValue: 'Zoom in' });
    const zoomOutLabel = t('map.zoomOut', { defaultValue: 'Zoom out' });
    const resetLabel = t('map.resetZoom', { defaultValue: 'Reset zoom' });
    const fullscreenLabel = isFullscreen
        ? t('map.exitFullscreen', { defaultValue: 'Exit fullscreen' })
        : t('map.fullscreen', { defaultValue: 'Fullscreen' });

    return (
        <>
            <div className="map-controls map-controls-start">
                {hasRings && (
                    <div className="map-controls-layers">
                        <div className="map-controls-group">
                            <button type="button" role="checkbox" aria-checked={isRingsOn} onClick={onToggleRings}>
                                <span className="map-controls-check">{isRingsOn && <FaCheck size={8} />}</span>
                                {t('map.rings', { defaultValue: 'Rings' })}
                            </button>
                        </div>
                    </div>
                )}
                {/* Fullscreen zooms with the plain wheel, and a zoomed map needs the room more than the tip. */}
                {!isFullscreen && scale <= MAP_MIN_ZOOM && (
                    <span className="map-controls-hint">{t('map.zoomHint', { defaultValue: 'Ctrl + scroll to zoom' })}</span>
                )}
            </div>
            <div className="map-controls map-controls-zoom">
                <div className="map-controls-group">
                    <button type="button" title={fullscreenLabel} aria-label={fullscreenLabel} onClick={onToggleFullscreen}>
                        {isFullscreen ? <FaCompress size={12} /> : <FaExpand size={12} />}
                    </button>
                </div>
                <div className="map-controls-group map-controls-stack">
                    <button type="button" title={zoomInLabel} aria-label={zoomInLabel} disabled={scale >= MAP_MAX_ZOOM} onClick={onZoomIn}>
                        <FaPlus size={12} />
                    </button>
                    <button type="button" title={zoomOutLabel} aria-label={zoomOutLabel} disabled={scale <= MAP_MIN_ZOOM} onClick={onZoomOut}>
                        <FaMinus size={12} />
                    </button>
                    {scale > MAP_MIN_ZOOM && (
                        <button type="button" className="map-controls-level" title={resetLabel} onClick={onResetZoom}>
                            {formatZoom(scale)}
                        </button>
                    )}
                </div>
            </div>
        </>
    );
};

export default MapControls;
