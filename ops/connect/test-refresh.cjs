'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const path = require('node:path');
const {tmpdir} = require('node:os');
const {createHash} = require('node:crypto');
const {refresh} = require('./refresh-release.cjs');

test('only refresh after full release verification, retain prior catalog on corruption', async t=>{
  const root = await fs.mkdtemp(path.join(tmpdir(),'connect-catalog-'));
  t.after(()=>fs.rm(root,{force:true,recursive:true}));
  const version = '1.2.3-preview';
  const base = path.join(root,'downloads');
  const name = 'digitalogic-connect-windows-x86_64.zip';
  const file = path.join(base,version,name);
  const manifest = path.join(base,'manifest.json');
  const payload = 'test';
  const release = {version,channel:'preview',commit:'a'.repeat(40),
    files:[{name,bytes:4,sha256:createHash('sha256').update(payload).digest('hex')}]};
  await fs.mkdir(path.dirname(file),{recursive:true});
  await fs.writeFile(manifest,JSON.stringify(release));
  await assert.rejects(refresh(root),/ENOENT/);
  await fs.writeFile(file,payload);
  await assert.rejects(refresh(root,true),/out of date/);
  assert.deepEqual(await refresh(root),{version,verified:1,updated:4});
  assert.equal((await refresh(root,true)).updated,0);
  const current = ()=>fs.readFile(path.join(root,'fa.html'),'utf8');
  const prior = await current();
  assert.ok(prior.includes(release.files[0].sha256));
  await fs.writeFile(file,'test2');
  await assert.rejects(refresh(root),/Size mismatch/);
  await fs.writeFile(file,'nope');
  await assert.rejects(refresh(root),/Digest mismatch/);
  await fs.writeFile(manifest,JSON.stringify({...release,version:'..'}));
  await assert.rejects(refresh(root),/Invalid release/);
  assert.equal(await current(),prior);
});
