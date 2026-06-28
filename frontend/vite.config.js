import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
// Inside docker-compose the Drupal service is reachable as http://drupal:80.
// Override with DRUPAL_URL when running the dev server outside compose.
const target = process.env.DRUPAL_URL || 'http://drupal:80';
// changeOrigin:false keeps the original Host header (localhost:5173) so Drupal
// generates correct absolute URLs (OAuth2 redirect, form actions, etc.).
// settings.music_share.php trusts this reverse proxy.
const proxy = Object.fromEntries([
    '/jsonapi',
    '/oauth', // OAuth2: /oauth/authorize, /oauth/token, /oauth/revoke
    '/user', // Drupal login / register pages shown during authorize flow
    '/core',
    '/themes',
    '/modules',
    '/sites',
    '/libraries',
].map((path) => [path, { target, changeOrigin: false }]));
export default defineConfig({
    plugins: [react()],
    server: {
        host: true,
        port: 5173,
        proxy,
        allowedHosts: true, // allow any hostname (CodeSandbox, Codespaces, etc.)
    },
});
