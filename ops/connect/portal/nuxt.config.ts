export default defineNuxtConfig({
  compatibilityDate: '2026-10-01',
  telemetry: false,
  devtools: { enabled: false },
  modules: ['@nuxt/ui'],
  css: ['~/assets/portal.css'],
  ui: { fonts: false, colorMode: false },
  icon: {
    provider: 'server', serverBundle: { collections: ['lucide'] },
    clientBundle: { scan: true, sizeLimitKb: 128 }
  },
  runtimeConfig: { catalog: '/var/www/sites/digitalogic-connect/.verified-release.json' },
  app: { head: {
    link: [
      { rel: 'icon', href: '/icon.png' },
      { rel: 'manifest', href: '/site.webmanifest' }
    ],
    script: [{ src: '/appearance.js', tagPosition: 'head', tagPriority: 'critical' }]
  } },
  sourcemap: { server: false, client: false },
  nitro: { preset: 'node-server', compressPublicAssets: false },
  vite: { build: { assetsInlineLimit: 0 } }
})
