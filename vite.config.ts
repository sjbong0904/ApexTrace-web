import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  // `npm run dev` has no Worker, so send its paths to the live site (read-only lookups), or to API_TARGET.
  server: {
    proxy: Object.fromEntries(['/api', '/premium/'].map((path) => [
      path, { target: process.env.API_TARGET ?? 'https://apextrace.sinizlab.com', changeOrigin: true },
    ])),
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
          return 'vendor';
        },
      },
    },
  },
});
