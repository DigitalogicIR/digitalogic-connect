'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const {renderPages} = require('./render-pages.cjs');

const release = {
  channel: 'preview', version:'1.2.3-preview', commit:'a'.repeat(40),
  files:['android-x86_64.apk','android-aarch64.apk','android-armv7.apk','linux-x86_64.tar.gz','windows-aarch64.zip']
    .map((suffix,i)=>({name:'digitalogic-connect-'+suffix, bytes:(i+2)*1048576, sha256:String(i+1).repeat(64)}))
};
const base = 'https://connect.digitalogic.ir/';

test('both static catalogs, schema, localized metadata and discovery files agree', async()=>{
  const output = await renderPages(release);
  const links = release.files.map(row=>base+'downloads/'+release.version+'/'+row.name).sort();
  for (const [filename,lang,locale] of [['index.html','en','en_US'],['fa.html','fa','fa_IR']]) {
    const html = output[filename];
    const url = base+(lang==='fa'?'fa.html':'');
    assert.ok(html.includes('<html lang="'+lang+'" dir="'+(lang==='fa'?'rtl':'ltr')+'">'));
    assert.ok(html.includes('<link rel="canonical" href="'+url+'">'));
    assert.ok(html.includes('property="og:locale" content="'+locale+'"'));
    assert.ok(html.includes('property="og:url" content="'+url+'"'));
    assert.match(html,/name="twitter:card"/);
    assert.ok(html.includes('hreflang="x-default" href="'+base+'"'));
    assert.match(html,/YekanBakh(FaNum)?-VF\.woff2/);
    const direct = Array.from(html.matchAll(/class="snapshot-link" href="([^"]+)"/g),m=>new URL(m[1],url).href);
    assert.deepEqual(direct.sort(),links);
    for (const file of release.files) assert.ok(html.includes('<code dir="ltr">'+file.sha256+'</code>'));
    assert.equal(html.includes('1.5.5-connect.preview.6'),false);
    const data = [...html.matchAll(/<script type="application\/ld\+json" id="release-data">([^<]+)<\/script>/g)];
    assert.equal(data.length,1);
    const [software,faq] = JSON.parse(data[0][1])['@graph'];
    assert.equal(software.softwareVersion,release.version);
    assert.deepEqual(software.downloadUrl.sort(),links);
    assert.equal(software.url,url);
    assert.ok(faq.mainEntity.length>0);
    for (const question of faq.mainEntity) {
      assert.ok(html.includes('<summary>'+question.name+'</summary>'));
      assert.ok(html.includes('<p>'+question.acceptedAnswer.text+'</p>'));
    }
    assert.ok(output['sitemap.xml'].includes('<loc>'+url+'</loc>'));
  }
  assert.equal((output['sitemap.xml'].match(/hreflang="x-default"/g)||[]).length,2);
  assert.ok(output['robots.txt'].includes('Sitemap: '+base+'sitemap.xml'));
});

test('reject unknown channels, incomplete, duplicate, malformed and ambiguous publication data',async()=>{
  for (const change of [
    {channel:'nightly'}, {version:'../../other'}, {commit:'unknown'}, {files:[]},
    {files:[...release.files,null]}, {files:[...release.files,release.files[0]]},
    {files:[...release.files,{...release.files[0],name:'<script>'}]},
    {files:[{...release.files[0],sha256:'bad'}]}
  ]) await assert.rejects(renderPages({...release,...change}));
});

test('Android ordering prioritizes ARM64 for manual choice without inferring a match', async()=>{
  const {readManifest,identify} = await import('./web/transfer.mjs');
  const {packagesFor} = await import('./web/catalog.mjs');
  const files = readManifest(release);
  const ua = 'Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 Mobile';
  const info = identify(ua);
  assert.equal(info.arch,'');
  assert.deepEqual(packagesFor(files,info.platform).map(x=>x.arch),['aarch64','armv7','x86_64']);
  for (const [architecture,bitness,expected] of [['arm','64','aarch64'],['arm','32','armv7'],['x86','64','x86_64']]){
    const hint = identify(ua,{architecture,bitness});
    const best = files.find(file=>file.platform===hint.platform && file.arch===hint.arch);
    assert.equal(packagesFor(files,hint.platform,best)[0].arch,expected);
  }
  assert.equal(identify('Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)').platform,'');
});
