'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const { androidFiles, checkContents } = require('./verify-apks.cjs');

const files = ['aarch64', 'armv7', 'x86_64'].map(arch => ({
  name: 'digitalogic-connect-android-' + arch + '.apk', bytes: 42, sha256: 'a'.repeat(64),
}));
const entries = [
  'AndroidManifest.xml', 'classes.dex', 'assets/flutter_assets/AssetManifest.bin',
  'lib/arm64-v8a/libapp.so', 'lib/arm64-v8a/libflutter.so', 'lib/arm64-v8a/librustdesk.so',
];

test('accepts a complete split set and ignores desktop files', () => {
  assert.deepEqual(androidFiles({ files: [...files, { name: 'desktop.zip' }] }), files);
  for (const invalid of [files.slice(1), [...files, files[0]], [files[0], files[0], files[2]],
    ...[{ name: '../other.apk' }, { bytes: 0 }, { sha256: 'invalid' }].map(patch =>
      [{ ...files[0], ...patch }, ...files.slice(1)])]) {
    assert.throws(() => androidFiles({ files: invalid }), /release entry/);
  }
});

test('rejects missing native payloads, conflicting ABIs and duplicate entries', () => {
  assert.throws(() => checkContents('arm64-v8a', entries.slice(0, -1)), /librustdesk/);
  assert.throws(() => checkContents('arm64-v8a', [...entries, 'lib/x86_64/libapp.so']), /ABI/);
  assert.throws(() => checkContents('arm64-v8a', [...entries, entries[0]]), /Duplicate/);
});

test('reports only font assets absent at the Flutter loader paths', () => {
  const fonts = ['ConnectYekanBakhVF.ttf', 'ConnectIntra.ttf'];
  assert.deepEqual(checkContents('arm64-v8a', [...entries, ...fonts]), fonts);
  const staged = fonts.map(font => 'assets/flutter_assets/assets/' + font);
  assert.deepEqual(checkContents('arm64-v8a', [...entries, staged[0]]), [fonts[1]]);
  assert.deepEqual(checkContents('arm64-v8a', [...entries, ...staged]), []);
});
