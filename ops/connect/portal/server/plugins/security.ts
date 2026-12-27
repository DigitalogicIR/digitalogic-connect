import { randomBytes } from 'node:crypto'
export default defineNitroPlugin(app => {
  app.hooks.hook('render:html', (html, { event }) => {
    const nonce = randomBytes(18).toString('base64')
    for (const part of [html.head,html.bodyPrepend,html.body,html.bodyAppend]) {
      for (let i=0; i<part.length; i++) {
        part[i] = part[i]!.replace(/<script(?=[\s>])/g, '<script nonce="' + nonce + '"')
      }
    }
    setHeader(event,'Cache-Control','no-store')
    setHeader(event,'Content-Security-Policy',[
      "default-src 'self'", "script-src 'self' 'nonce-" + nonce + "'",
      "style-src 'self' 'unsafe-inline'", "font-src 'self' https://media.digitalogic.ir",
      "img-src 'self' data: blob:", "object-src 'none'", "frame-ancestors 'none'",
      "base-uri 'none'", "form-action 'self'"
    ].join('; '))
  })
})
