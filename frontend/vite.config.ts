import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  // The browser sees one origin in development, as it will in production. No CORS is needed and
  // the refresh cookie works.
  server: { proxy: { '/api': 'http://localhost:3000' } },
});
