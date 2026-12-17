import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {defineConfig} from 'vite';

export default defineConfig(() => {
  return {
    base: '/OpenAttendance/',
    plugins: [
      react(),
      tailwindcss(),
      {
        name: 'copy-pages-assets-and-rename-index',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(__dirname, 'dist-pages');
          const landingHtml = path.resolve(distDir, 'landing.html');
          const indexHtml = path.resolve(distDir, 'index.html');
          if (fs.existsSync(landingHtml)) {
            fs.renameSync(landingHtml, indexHtml);
          }
          const srcAssets = path.resolve(__dirname, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, {recursive: true, force: true});
          }
        },
      },
    ],
    resolve: {
      dedupe: ['react', 'react-dom'],
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    build: {
      outDir: 'dist-pages',
      emptyOutDir: true,
      rollupOptions: {
        input: {
          main: path.resolve(__dirname, 'landing.html'),
        },
      },
    },
  };
});
