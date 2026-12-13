import { defineConfig } from 'vite';
import { cloudflare } from '@cloudflare/vite-plugin';
// Static assets are embedded by scripts/build-assets.mjs so every URL passes
// through the private showcase access gate. Do not expose public/ separately.
export default defineConfig({ publicDir: false, plugins: [cloudflare()] });
