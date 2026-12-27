const {test} = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs/promises')
const os = require('node:os')
const path = require('node:path')
const { createHash } = require('node:crypto')
const { refresh } = require('../../refresh-release.cjs')
const devices = import('../shared/device.mjs')

test('Windows desktop, server and fallback signals', async () => {
  const {detect,recommended} = await devices
  const windows = {userAgent:'Mozilla (Windows NT 10.0; Win64; x64)',platform:'Win32'}
  const file = {platform:'windows',arch:'x86_64'}
  assert.equal(detect(windows,{platformVersion:'13.1.0'}).name,'Windows 11+')
  assert.equal(detect(windows,{architecture:'arm',bitness:'64'}).arch,'aarch64')
  assert.equal(recommended([file],detect(windows)),file)
  assert.equal(recommended([file],detect(windows,{},'server')),undefined)
  assert.equal(detect({userAgent:'Windows Server',platform:'Win32'}).role,'server')
  assert.equal(detect({userAgent:'Windows NT 6.1',platform:'Win32'}).name,'Windows 7')
  assert.equal(detect({userAgent:'Windows NT 6.1',platform:'Win32'}).arch,'')
  assert.equal(detect(windows,{architecture:'x86',bitness:'32',wow64:true}).arch,'x86_64')
  assert.equal(recommended([file],detect(windows,{architecture:'x86',bitness:'32'})),undefined)
})
test('unavailable OS, ambiguous Android and Linux CPU data', async () => {
  const {detect,recommended} = await devices
  assert.equal(detect({userAgent:'Macintosh',platform:'MacIntel',maxTouchPoints:3}).os,'ios')
  assert.equal(detect({userAgent:'Linux CrOS x86_64'}).os,'chromeos')
  assert.equal(detect({userAgent:'Android 10; K',platform:''},{architecture:'arm'}).arch,'')
  assert.equal(detect({userAgent:'Android 10; K'},{architecture:'arm',bitness:'32'}).arch,'armv7')
  assert.equal(detect({userAgent:'Linux aarch64'}).arch,'aarch64')
  assert.equal(recommended([],detect({userAgent:'Linux x86_64'})),undefined)
})
test('two canonical locales with no static HTML routes',async()=>{
  const {routeTo,sections} = await import('../shared/routes.mjs')
  const routes = ['en','fa'].flatMap(lang=>sections.map(p=>routeTo(lang,p)))
  assert.equal(new Set(routes).size,18)
  assert.equal(routeTo('fa'),'/')
  assert.equal(routeTo('en','download'),'/en/download')
  assert.ok(routes.every(url=>!url.includes('.html')))
})
test('SSR snapshot validates each version, redacts fields and preserves the last good publication',async t=>{
  const root=await fs.mkdtemp(path.join(os.tmpdir(),'portal-'))
  t.after(()=>fs.rm(root,{force:true,recursive:true}))
  const bytes=Buffer.from('fixture')
  const data={version:'1.5.5-connect.preview.2',channel:'preview',commit:'a'.repeat(40),
    files:[{name:'digitalogic-connect-windows-x86_64.zip',bytes:bytes.length,
      sha256:createHash('sha256').update(bytes).digest('hex')}],ignored:'ignored'}
  const downloads=path.join(root,'downloads')
  const manifest=path.join(downloads,'manifest.json')
  const snapshot=path.join(root,'.verified-release.json')
  for(const n of [1,2,3]){
    const version='1.5.5-connect.preview.'+n
    const dir=path.join(downloads,version)
    await fs.mkdir(dir,{recursive:true})
    await fs.writeFile(path.join(dir,data.files[0].name),bytes)
    await fs.writeFile(path.join(dir,'manifest.json'),JSON.stringify({...data,version}))
  }
  await fs.writeFile(manifest,JSON.stringify(data))
  await refresh(root,false,true)
  const prior=await fs.readFile(snapshot,'utf8')
  assert.equal(JSON.parse(prior).history.length,1)
  assert.equal(prior.includes('ignored'),false)
  assert.equal((await refresh(root,true,true)).updated,0)
  await fs.writeFile(manifest,JSON.stringify({...data,files:data.files.concat(data.files)}))
  await assert.rejects(refresh(root,false,true))
  await fs.writeFile(manifest,JSON.stringify(data))
  await fs.writeFile(path.join(downloads,data.version,data.files[0].name),'damaged')
  await assert.rejects(refresh(root,false,true),/Digest mismatch/)
  assert.equal(await fs.readFile(snapshot,'utf8'),prior)
})

test('platform cards put the matching OS first without hiding alternatives or inferring the processor', async () => {
  const {deviceFirst,recommended} = await devices
  const groups = ['windows','android','linux'].map(key=>({key}))
  const android = {os:'android',arch:''}
  assert.deepEqual(deviceFirst(groups,android).map(g=>g.key),['android','windows','linux'])
  assert.deepEqual(deviceFirst(groups,{os:'linux'}).map(g=>g.key),['linux','windows','android'])
  assert.equal(deviceFirst(groups,{os:'ios'}),groups)
  assert.equal(deviceFirst(groups,undefined),groups)
  assert.equal(groups[0].key,'windows')
  assert.equal(recommended([{platform:'android',arch:'aarch64'}],android),undefined)
})
