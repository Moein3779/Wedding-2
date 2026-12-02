import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {defineConfig} from 'vite';

export default defineConfig(() => {
  return {
    base: process.env.VITE_BASE_PATH || './',
    build: {
      outDir: 'dist',
      emptyOutDir: true,
    },
    plugins: [
      react(),
      tailwindcss(),
      // Copies src/assets into dist/ so root-relative URLs like
      // "/src/assets/images/..." (e.g. generate_image output) still resolve
      // in production builds. Do not remove.
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(__dirname, 'dist');
          const srcAssets = path.resolve(__dirname, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, {recursive: true, force: true});
          }
        },
      },
      {
        name: 'serve-backup-zip-in-dev',
        apply: 'serve',
        configureServer(server) {
          const downloadableFiles: Record<string, {file: string; contentType: string}> = {
            '/Moein-Fatemeh-Wedding-GitHub-Pages.zip': {
              file: 'backups/Moein-Fatemeh-Wedding-GitHub-Pages.zip',
              contentType: 'application/zip',
            },
            '/backups/Moein-Fatemeh-Wedding-GitHub-Pages.zip': {
              file: 'backups/Moein-Fatemeh-Wedding-GitHub-Pages.zip',
              contentType: 'application/zip',
            },
            '/Moein-Fatemeh-Wedding-GitHub-Pages-SOURCE.txt': {
              file: 'backups/Moein-Fatemeh-Wedding-GitHub-Pages-SOURCE.txt',
              contentType: 'text/plain; charset=utf-8',
            },
            '/Moein-Fatemeh-Wedding-PART1-CODE.txt': {
              file: 'backups/Moein-Fatemeh-Wedding-PART1-CODE.txt',
              contentType: 'text/plain; charset=utf-8',
            },
            '/Moein-Fatemeh-Wedding-PART2-IMAGES-BASE64.txt': {
              file: 'backups/Moein-Fatemeh-Wedding-PART2-IMAGES-BASE64.txt',
              contentType: 'text/plain; charset=utf-8',
            },
          };

          server.middlewares.use((req, res, next) => {
            const rawUrl = req.url || '';
            const [urlPath, queryString = ''] = rawUrl.split('?');
            const isGetOrHead = req.method === 'GET' || req.method === 'HEAD';
            const entry = isGetOrHead ? downloadableFiles[urlPath] : undefined;
            if (entry) {
              const targetFile = path.resolve(__dirname, entry.file);
              if (fs.existsSync(targetFile)) {
                const stat = fs.statSync(targetFile);
                const inlineView = new URLSearchParams(queryString).get('view') === '1';
                const downloadName = path.basename(entry.file);
                res.statusCode = 200;
                res.setHeader('Content-Type', entry.contentType);
                res.setHeader('Content-Length', String(stat.size));
                res.setHeader(
                  'Content-Disposition',
                  `${inlineView ? 'inline' : 'attachment'}; filename="${downloadName}"`
                );
                if (req.method === 'HEAD') {
                  res.end();
                } else {
                  fs.createReadStream(targetFile).pipe(res);
                }
                return;
              }
            }
            next();
          });
        },
      },
    ],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
