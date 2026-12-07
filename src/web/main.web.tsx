import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource-variable/inter'
import '../index.css'
import { i18nReady } from '../i18n'
import { ThemeProvider } from '../theme'
import SimpleWebApp from './SimpleWebApp'
import { startImageCache } from '../utils/imageSource'

const root = document.getElementById('root')!

Promise.all([i18nReady, startImageCache()])
    .then(() => {
        createRoot(root).render(
            <StrictMode>
                <ThemeProvider>
                    <SimpleWebApp />
                </ThemeProvider>
            </StrictMode>,
        )
    })
    .catch((err) => {
        console.error(err)
        root.innerHTML = '<div style="min-height:100vh;display:flex;align-items:center;justify-content:center;color:#c8cdd3">Failed to load. Please refresh the page.</div>'
    })
