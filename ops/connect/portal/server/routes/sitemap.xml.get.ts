import { origin, sections, routeTo } from '../../shared/routes.mjs'
export default defineEventHandler(event => {
  setHeader(event, 'Content-Type', 'application/xml; charset=utf-8')
  const locales = ['fa','en','x-default']
  const entries = sections.flatMap(key => locales.slice(0,2).map(lang =>
    '<url><loc>' + origin + routeTo(lang,key) + '</loc>' +
    locales.map(code => '<xhtml:link rel="alternate" hreflang="' + code + '" href="' +
      origin + routeTo(code === 'en' ? 'en' : 'fa', key) + '"/>').join('') + '</url>'
  ))
  return '<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">' + entries.join('') + '</urlset>'
})
