import { FaDownload, FaLock } from 'react-icons/fa';
import { useTranslation } from 'react-i18next';
import { OVERWOLF_STORE_URL } from '../constants/app';
import './appOnlyNotice.css';

/** Says where a locked feature works, with a download link once the store page exists. */
const AppOnlyNotice = ({ text }: { text: string }) => {
    const { t } = useTranslation();
    return (
        <div className="app-only">
            <FaLock size={11} aria-hidden />
            <span>{text}</span>
            {OVERWOLF_STORE_URL !== '' && (
                <a href={OVERWOLF_STORE_URL} target="_blank" rel="noopener noreferrer">
                    <FaDownload size={10} aria-hidden />
                    {t('nav.downloadApp', { defaultValue: 'Download app' })}
                </a>
            )}
        </div>
    );
};

export default AppOnlyNotice;
