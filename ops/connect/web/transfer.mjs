// The same transfer contract as digitalogic.ir/app, adapted for signed and portable clients.
const formats = {windows: 'zip', linux: 'tar.gz', android: 'apk'};
export function readManifest(data) {
  if (typeof data?.version !== 'string' || !/^[a-z0-9][a-z0-9._-]{0,62}$/.test(data.version)
      || !Array.isArray(data.files)) throw Error('Invalid release');
  const files = [];
  for (const row of data.files) {
    if (typeof row?.name !== 'string') continue;
    const m = /^digitalogic-connect-(windows|android|linux)-(x86_64|aarch64|armv7)\.(zip|tar\.gz|apk)$/.exec(row.name);
    if (!m || formats[m[1]] !== m[3] || (m[2] === 'armv7' && m[1] !== 'android')) continue;
    if (typeof row.sha256 !== 'string' || !/^[a-f0-9]{64}$/.test(row.sha256)
        || !Number.isSafeInteger(row.bytes) || row.bytes <= 0 || row.bytes > 536870912
        || data.files.filter(x => x?.name === row.name).length !== 1) continue;
    files.push({platform:m[1], arch:m[2], ext:m[3], bytes:row.bytes, name:row.name, sha256:row.sha256,
      url:'/downloads/' + data.version + '/' + row.name});
  }
  if (!files.length) throw Error('No supported packages');
  return files;
}
export function identify(ua, hints = {}) {
  const platform = /Android/i.test(ua) ? 'android' : /Windows/i.test(ua) ? 'windows' :
    /Linux/i.test(ua) && !/CrOS/i.test(ua) ? 'linux' : '';
  let arch = '';
  if (hints.architecture) {
    if (/^(arm|arm64|aarch64)$/i.test(hints.architecture)) {
      if (hints.bitness === '64') arch = 'aarch64';
      else if (hints.bitness === '32' && platform === 'android') arch = 'armv7';
    } else if (hints.architecture === 'x86' && (hints.bitness === '64' || hints.wow64)) arch = 'x86_64';
  } else if (/arm64|aarch64/i.test(ua)) arch = 'aarch64';
  else if (/x86_64|Win64|WOW64|amd64/i.test(ua) || hints.wow64) arch = 'x86_64';
  else if (/armv7/i.test(ua) && platform === 'android') arch = 'armv7';
  return {platform,arch};
}
export async function receive(file, signal, progress, checking) {
  const response = await fetch(file.url, {signal, credentials:'omit', redirect:'error',cache:'no-store'});
  const length = response.headers.get('content-length');
  if (response.status !== 200 || !response.body || (length !== null && Number(length) !== file.bytes)
      || /^text\//i.test(response.headers.get('content-type') || '')) {
    await response.body?.cancel();
    throw Error('Unexpected response');
  }
  const bytes = new Uint8Array(file.bytes);
  const reader = response.body.getReader();
  let received = 0;
  try {
    for (;;) {
      const {done,value} = await reader.read();
      if (done) break;
      if (received + value.byteLength > file.bytes) throw Error('Overflow');
      bytes.set(value, received);
      received += value.byteLength;
      progress(received);
    }
  } catch (e) {
    await reader.cancel().catch(() => {});
    throw e;
  } finally { reader.releaseLock(); }
  if (received !== file.bytes) throw Error('Incomplete file');
  checking();
  const hash = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes));
  if (signal.aborted) throw signal.reason;
  const hex = Array.from(hash, n => n.toString(16).padStart(2, '0')).join('');
  if (hex !== file.sha256) throw Error('Mismatch');
  const type = {apk:'application/vnd.android.package-archive',zip:'application/zip','tar.gz':'application/gzip'}[file.ext];
  return new Blob([bytes], {type});
}
