'use strict';
// A new manifest is the publication trigger. Never sign, edit or infer package identities here.
const path = require('node:path');
const fs = require('node:fs/promises');
const {constants} = require('node:fs');
const {createHash, randomBytes} = require('node:crypto');
const {renderPages} = require('./render-pages.cjs');

async function verifyFiles(downloads,release) {
  const dir = path.join(downloads,release.version);
  if (!(await fs.lstat(dir)).isDirectory()) throw Error('Expected a local release directory');
  for (const {name,bytes,sha256} of release.files) {
    const file = await fs.open(path.join(dir,name),constants.O_RDONLY | (constants.O_NOFOLLOW || 0));
    try {
      const st = await file.stat();
      if (!st.isFile() || st.size !== bytes) throw Error('Size mismatch for '+name);
      const hash = createHash('sha256');
      for await (const chunk of file.createReadStream({autoClose:false})) hash.update(chunk);
      if (hash.digest('hex') !== sha256) throw Error('Digest mismatch for '+name);
    } finally { await file.close(); }
  }
}

async function refresh(root, checkOnly = false, portal = false) {
  const downloads = path.join(root,'downloads');
  const manifest = path.join(downloads,'manifest.json');
  const before = await fs.readFile(manifest,'utf8');
  const release = JSON.parse(before);
  let pages;
  if (portal) {
    const {readManifest} = await import('./web/transfer.mjs');
    const clean = data => {
      const files = readManifest(data);
      const {version,channel,commit} = data;
      if (files.length !== data.files.length || !['preview','stable'].includes(channel)
          || typeof commit !== 'string' || !/^[a-f0-9]{40}$/.test(commit)) {
        throw Error('Incomplete or ambiguous release');
      }
      return {version,channel,commit,files:files.map(({name,bytes,sha256})=>({name,bytes,sha256}))};
    };
    const current = clean(release);
    const history = [];
    // Only reviewed past releases. Never enumerate staged or withdrawn builds.
    for (const n of [6,5,4,3,2,1]) {
      const version = '1.5.5-connect.preview.' + n;
      if (version === current.version) continue;
      if (current.version.startsWith('1.5.5-connect.preview.') &&
          Number(current.version.split('.').pop()) < n) continue;
      const pathToManifest = path.join(downloads,version,'manifest.json');
      try {
        const original = await fs.readFile(pathToManifest,'utf8');
        const prior = clean(JSON.parse(original));
        if (prior.version !== version || prior.channel !== 'preview') throw Error('Unexpected release');
        await verifyFiles(downloads,prior);
        if (original !== await fs.readFile(pathToManifest,'utf8')) throw Error('Archive changed');
        history.push(prior);
      } catch (error) {
        if (error.code !== 'ENOENT') console.warn('Omitting unverified archived version',version);
      }
    }
    pages = {'.verified-release.json': JSON.stringify({...current,history}) + '\n'};
  } else pages = await renderPages(release);
  await verifyFiles(downloads,release);
  const changes = [];
  for (const [name,text] of Object.entries(pages)) {
    const target = path.join(root,name);
    const previous = await fs.readFile(target,'utf8').catch(e=>{
      if (e.code !== 'ENOENT') throw e;
      return null;
    });
    if (previous !== text) changes.push({target,text,previous});
  }
  if (checkOnly && changes.length) throw Error('Generated pages are out of date');
  const suffix = '.next-'+randomBytes(8).toString('hex');
  const replaced = [];
  try {
    for (const {target,text} of changes) await fs.writeFile(target+suffix,text,{flag:'wx',mode:0o644});
    if (before !== await fs.readFile(manifest,'utf8')) throw Error('Manifest changed during verification');
    for (const page of changes) {
      await fs.rename(page.target+suffix,page.target);
      replaced.push(page);
    }
  } catch (error) {
    for (const {target,previous} of replaced.reverse()) {
      if (previous == null) await fs.unlink(target);
      else {
        await fs.writeFile(target+suffix,previous,{flag:'wx',mode:0o644});
        await fs.rename(target+suffix,target);
      }
    }
    throw error;
  } finally {
    for (const {target} of changes) await fs.rm(target+suffix,{force:true});
  }
  return {version:release.version, verified:release.files.length, updated:changes.length};
}
module.exports = {refresh};
if (require.main === module) {
  const [root,flag] = process.argv.slice(2);
  if (!root || (flag && !['--check','--portal','--check-portal'].includes(flag))) throw Error('Usage: node refresh-release.cjs WEB_ROOT [--check|--portal|--check-portal]');
  refresh(path.resolve(root),flag?.startsWith('--check'),flag?.endsWith('portal')).then(receipt=>console.log(JSON.stringify(receipt)))
    .catch(e=>{console.error(e.message);process.exitCode=1;});
}
