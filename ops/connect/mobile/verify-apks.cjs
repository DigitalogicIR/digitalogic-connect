'use strict';

const { createHash } = require('node:crypto');
const { execFileSync } = require('node:child_process');
const { createReadStream, readFileSync } = require('node:fs');
const { resolve } = require('node:path');

const splits = new Map([
  ['digitalogic-connect-android-aarch64.apk', 'arm64-v8a'],
  ['digitalogic-connect-android-armv7.apk', 'armeabi-v7a'],
  ['digitalogic-connect-android-x86_64.apk', 'x86_64'],
]);
const fonts = ['ConnectYekanBakhVF.ttf', 'ConnectIntra.ttf'];

function androidFiles(manifest) {
  const files = manifest.files.filter(file => /\.apk$/i.test(file.name));
  if (files.length !== splits.size || new Set(files.map(file => file.name)).size !== splits.size ||
      files.some(file => !splits.has(file.name) || !Number.isSafeInteger(file.bytes) || file.bytes < 1 ||
        typeof file.sha256 !== 'string' || !/^[a-f0-9]{64}$/.test(file.sha256))) {
    throw new Error('Expected exactly one valid release entry for each Android ABI');
  }
  return files;
}

function checkContents(abi, names) {
  const entries = new Set(names);
  if (entries.size !== names.length) throw new Error('Duplicate archive entry');
  if (names.some(name => /^lib\/.+\.so$/.test(name) && !name.startsWith('lib/' + abi + '/'))) {
    throw new Error('Unexpected ABI in split APK');
  }
  for (const required of ['AndroidManifest.xml', 'classes.dex', 'assets/flutter_assets/AssetManifest.bin',
    ...['libapp.so', 'libflutter.so', 'librustdesk.so'].map(lib => 'lib/' + abi + '/' + lib)]) {
    if (!entries.has(required)) throw new Error('Missing ' + required);
  }
  return fonts.filter(font => !entries.has('assets/flutter_assets/assets/' + font));
}

async function verify(file, directory) {
  const path = resolve(directory, file.name);
  const sha256 = createHash('sha256');
  let bytes = 0;
  for await (const chunk of createReadStream(path)) {
    sha256.update(chunk);
    bytes += chunk.length;
  }
  if (bytes !== file.bytes || sha256.digest('hex') !== file.sha256) {
    throw new Error('Package size or SHA-256 mismatch');
  }
  const abi = splits.get(file.name);
  const names = execFileSync('unzip', ['-Z1', path], { encoding: 'utf8', windowsHide: true });
  const missingFonts = checkContents(abi, names.trimEnd().split(/\r?\n/));
  return { name: file.name, bytes, sha256: file.sha256, abi, missingFonts };
}

async function main(args) {
  const reportOnly = args[0] === '--report-fonts';
  if (reportOnly) args.shift();
  if (args.length !== 2) throw new Error('Usage: node verify-apks.cjs [--report-fonts] manifest.json APK_DIRECTORY');
  const files = androidFiles(JSON.parse(readFileSync(args[0], 'utf8')));
  for (const file of files) {
    const result = await verify(file, args[1]);
    console.log(JSON.stringify(result));
    if (result.missingFonts.length && !reportOnly) process.exitCode = 1;
  }
}

if (require.main === module) main(process.argv.slice(2)).catch(error => {
  console.error(error.message);
  process.exitCode = 1;
});

module.exports = { androidFiles, checkContents };
