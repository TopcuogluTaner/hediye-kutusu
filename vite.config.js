import { defineConfig } from 'vite';

// Link previews (WhatsApp, iMessage) only load an image from a full address, and Vercel tells the build its production domain.
const site = process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : '';

export default defineConfig({
  plugins: [{ name: 'site-url', transformIndexHtml: html => html.replaceAll('__SITE__', site) }],
});
