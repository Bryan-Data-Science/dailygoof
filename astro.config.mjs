import { defineConfig } from 'astro/config';
import { loadEnv } from 'vite';
const { PUBLIC_SITE_URL } = loadEnv(process.env.NODE_ENV || 'production', process.cwd(), 'PUBLIC_');
export default defineConfig({
  output: 'static',
  devToolbar: { enabled: false },
  trailingSlash: 'always',
  site: PUBLIC_SITE_URL || undefined,
});
