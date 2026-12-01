import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  // The page calls the API on its own origin; the Worker forwards /api/* to apextrace-api.
  define: { 'import.meta.env.VITE_API_BASE_URL': JSON.stringify('/api') },
  // `npm run dev` has no Worker, so send /api to the live site (read-only lookups).
  server: {
    proxy: { '/api': { target: 'https://apextrace.sinizlab.com', changeOrigin: true } },
  },
  build: {
    outDir: 'dist',
    sourcemap: false,
    chunkSizeWarningLimit: 1000,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (!id.includes('node_modules')) return undefined;
          if (id.includes('recharts')) return 'recharts';
          if (id.includes('react-icons')) return 'icons';
          if (id.includes('@supabase')) return 'supabase';
          return 'vendor';
        },
      },
    },
  },
});
