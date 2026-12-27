#!/usr/bin/env node
// Run against the staged downloads/manifest.json after packaging and before publishing the web root.
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const web = path.join(__dirname, 'web');
const base = 'https://connect.digitalogic.ir/';
const pages = {en: 'index.html', fa: 'fa.html'};
const alternates = {en: base, fa: base + 'fa.html', 'x-default': base};
const localized = Object.entries(alternates).map(([lang,url]) => 'rel="alternate" hreflang="'+lang+'" href="'+url+'"');

function slot(html, name, content) {
  const pattern = new RegExp('<!-- '+name+' -->[\\s\\S]*?<!-- /'+name+' -->', 'g');
  if (html.match(pattern)?.length !== 1) throw Error('Expected exactly one '+name+' slot');
  return html.replace(pattern, () => '<!-- '+name+' -->\n'+content+'\n<!-- /'+name+' -->');
}

async function renderPages(release) {
  const {readManifest} = await import('./web/transfer.mjs');
  const {catalog,packagesFor} = await import('./web/catalog.mjs');
  const {schema} = await import('./web/advisor.mjs');
  const files = readManifest(release);
  const {version,channel,commit} = release;
  if (files.length !== release.files.length || !['preview','stable'].includes(channel)
      || typeof commit !== 'string' || !/^[a-f0-9]{40}$/.test(commit)) {
    throw Error('Incomplete or ambiguous release');
  }

  const output = {};
  for (const [lang,filename] of Object.entries(pages)) {
    const fa = lang === 'fa';
    const {tr,platforms,archNames,size,icon} = catalog(fa);
    const url = alternates[lang];
    const html = fs.readFileSync(path.join(web,filename),'utf8').replace(/\r\n/g,'\n');
    const title = html.match(/<title>([^<]+)<\/title>/)[1];
    const description = html.match(/<meta name="description" content="([^"]+)">/)[1];
    const faq = html.match(/<section id="faq"[^>]*>([\s\S]+?)<\/section>/)[1];
    const questions = Array.from(faq.matchAll(/<summary>([^<]+)<\/summary>\s*<p>([^<]+)<\/p>/g),
      ([,label,content])=>({label,content}));
    if (!questions.length || questions.length !== faq.match(/<details\b/g)?.length)
      throw Error('Review FAQ markup before publishing '+lang);
    const choices = [];
    const channelLabel = channel === 'preview' ? tr('نسخهٔ آزمایشی','Preview') : tr('نسخهٔ پایدار','Stable');
    const note = tr('فهرست زمان انتشار ممکن است قدیمی باشد. پس از دانلود مستقیم، هش فایل را مقایسه کنید.',
      'This published list may be outdated. Compare the checksum after downloading directly.');
    const cards = [`<p class="snapshot-note">${channelLabel} <bdi dir="ltr">${version}</bdi> · ${note}</p>`];
    for (const [os,[name,kind,glyph,guide]] of Object.entries(platforms)) {
      const rows = packagesFor(files, os);
      if (!rows.length) continue;
      const links = [], hashes = [];
      for (const file of rows) {
        const arch = archNames[file.arch];
        const label = name+' '+arch;
        const volume = size(file.bytes);
        choices.push({os:{windows:'Windows',linux:'Linux',android:'Android'}[os],
          arch,title:label,size:volume,url:new URL(file.url,base).href});
        // Only allowlisted manifest values and static translation strings reach the markup.
        links.push(`<a class="snapshot-link" href="${file.url}" download="${file.name}" title="${file.name}" aria-label="${tr('دانلود ','Download ')}${label} · ${volume}"><bdi dir="ltr">${arch}</bdi><span>${volume}</span>${icon('M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4')}</a>`);
        hashes.push(`<bdi dir="ltr">${arch}</bdi><code dir="ltr">${file.sha256}</code>`);
      }
      cards.push(`<article class="platform">
<div class="os">${icon(glyph)}<div><h3>${name}</h3><small>${kind} · ${rows[0].ext.toUpperCase()}</small></div></div>
<p>${guide}</p>
${links.join('\n')}
<details><summary>${tr('هش فایل‌ها','File checksums')} <bdi dir="ltr">SHA-256</bdi></summary>${hashes.join('\n')}</details>
</article>`);
    }
    const graph = schema(url,fa?'fa-IR':'en',version,choices,questions);
    const metadata = `<link rel="canonical" href="${url}">
${localized.map(attrs=>'<link '+attrs+'>').join('\n')}
<meta property="og:type" content="website">
<meta property="og:site_name" content="Digitalogic Connect">
<meta property="og:url" content="${url}">
<meta property="og:locale" content="${tr('fa_IR','en_US')}">
<meta property="og:locale:alternate" content="${tr('en_US','fa_IR')}">
<meta property="og:title" content="${title}">
<meta property="og:description" content="${description}">
<meta property="og:image" content="${base}icon.png">
<meta property="og:image:alt" content="${tr('نشان دیجی کانکت','Digi Connect icon')}">
<meta name="twitter:card" content="summary">
<meta name="twitter:title" content="${title}">
<meta name="twitter:description" content="${description}">
<meta name="twitter:image" content="${base}icon.png">
<meta name="twitter:image:alt" content="${tr('نشان دیجی کانکت','Digi Connect icon')}">
<script type="application/ld+json" id="release-data">${JSON.stringify(graph).replaceAll('<','\\u003c')}</script>`;
    output[filename] = slot(slot(html,'metadata',metadata),'release',cards.join('\n'));
  }
  output['robots.txt'] = 'User-agent: *\nAllow: /\nSitemap: '+base+'sitemap.xml\n';
  const links = localized.map(attrs=>'    <xhtml:link '+attrs+' />').join('\n');
  output['sitemap.xml'] = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${Object.keys(pages).map(lang=>`  <url>
    <loc>${alternates[lang]}</loc>
${links}
  </url>`).join('\n')}
</urlset>
`;
  return output;
}

module.exports = {renderPages};
if (require.main === module) {
  const [, ,manifest, directory=web] = process.argv;
  if (!manifest) throw Error('Usage: node render-pages.cjs downloads/manifest.json [staged-web-root]');
  const release = JSON.parse(fs.readFileSync(manifest,'utf8'));
  renderPages(release).then(output=>{
    for (const [name,text] of Object.entries(output)) fs.writeFileSync(path.join(directory,name),text);
    console.log('Rendered '+release.version+' · '+release.files.length+' packages · '+Object.keys(output).join(', '));
  }).catch(error=>{console.error(error.message);process.exitCode=1;});
}
