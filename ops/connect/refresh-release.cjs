'use strict';
// A new manifest is the publication trigger. Never sign, edit or infer package identities here.
const path = require('node:path');
const fs = require('node:fs/promises');
const {constants} = require('node:fs');
const {createHash, randomBytes} = require('node:crypto');
const {renderPages} = require('./render-pages.cjs');

async function refresh(root, checkOnly = false) {
  const downloads = path.join(root,'downloads');
  const manifest = path.join(downloads,'manifest.json');
  const before = await fs.readFile(manifest,'utf8');
  const release = JSON.parse(before);
  const pages = await renderPages(release);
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
  if (!root || (flag && flag !== '--check')) throw Error('Usage: node refresh-release.cjs WEB_ROOT [--check]');
  refresh(path.resolve(root),flag === '--check').then(receipt=>console.log(JSON.stringify(receipt)))
    .catch(e=>{console.error(e.message);process.exitCode=1;});
}
