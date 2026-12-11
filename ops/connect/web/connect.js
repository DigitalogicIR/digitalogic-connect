'use strict';
const persian = document.documentElement.lang === 'fa';
const status = document.getElementById('status');
const list = document.getElementById('downloads');
const labels = {
  windows: 'Windows',
  linux: 'Linux',
  android: 'Android',
  x86_64: 'x64',
  aarch64: 'ARM64',
  armv7: 'ARMv7',
};
async function preferredFile() {
  const agent = navigator.userAgent;
  let details = {};
  try {
    details = await navigator.userAgentData?.getHighEntropyValues(['architecture', 'bitness']) || {};
  } catch {
    // All supported files stay visible when the browser withholds architecture.
  }
  const platform = /Android/i.test(agent) ? 'android' :
      /Windows/i.test(agent) ? 'windows' :
      /Linux/i.test(agent) ? 'linux' : '';
  let arch = '';
  if (details.architecture === 'arm' && details.bitness === '64' || /aarch64|arm64/i.test(agent)) {
    arch = 'aarch64';
  } else if (details.architecture === 'x86' && details.bitness === '64' || /x86_64|Win64|WOW64/i.test(agent)) {
    arch = 'x86_64';
  } else if (platform === 'android' && /armv7/i.test(agent)) {
    arch = 'armv7';
  }
  if (!platform || !arch) return '';
  const extension = { windows: 'zip', linux: 'tar.gz', android: 'apk' }[platform];
  return 'digitalogic-connect-' + platform + '-' + arch + '.' + extension;
}
async function loadDownloads() {
  const response = await fetch('/downloads/manifest.json', { cache: 'no-store' });
  if (!response.ok) return;
  const { files, version, channel } = await response.json();
  if (!Array.isArray(files) || !/^[a-z0-9][a-z0-9._-]{0,62}$/.test(version)) return;
  const preferred = await preferredFile();
  const ordered = [...files].sort((a, b) => Number(b?.name === preferred) - Number(a?.name === preferred));
  for (const file of ordered) {
    if (!file || typeof file.name !== 'string') continue;
    const asset = /^digitalogic-connect-(windows|linux|android)-(x86_64|aarch64|armv7)\.(zip|tar\.gz|apk)$/.exec(file.name);
    if (!asset || !/^[a-f0-9]{64}$/.test(file.sha256)) continue;
    const [, platform, arch, extension] = asset;
    if ({ windows: 'zip', linux: 'tar.gz', android: 'apk' }[platform] !== extension ||
        (arch === 'armv7' && platform !== 'android')) continue;
    const link = document.createElement('a');
    link.href = '/downloads/' + version + '/' + file.name;
    link.textContent = labels[platform] + ' · ' + labels[arch];
    link.title = file.name;
    link.dir = 'ltr';
    const checksum = document.createElement('code');
    checksum.className = 'checksum';
    checksum.dir = 'ltr';
    checksum.textContent = 'SHA-256 ' + file.sha256;
    const item = document.createElement('li');
    item.append(link);
    if (file.name === preferred) {
      const match = document.createElement('span');
      match.textContent = persian ? ' نسخهٔ مناسب دستگاه شما' : ' Matches this device';
      match.className = 'device-match';
      item.append(match);
    }
    if (Number.isSafeInteger(file.bytes) && file.bytes > 0) {
      const size = document.createElement('span');
      size.className = 'size';
      const unit = persian ? ' مِبی‌بایت' : ' MiB';
      size.textContent = new Intl.NumberFormat(persian ? 'fa-IR' : 'en', {
        maximumFractionDigits: 1,
      }).format(file.bytes / 1048576) + unit;
      item.append(size);
    }
    item.append(checksum);
    list.append(item);
  }
  if (list.childElementCount) {
    const label = channel === 'preview' ? (persian ? 'نسخهٔ آزمایشی ' : 'Preview ') :
      (persian ? 'نسخهٔ ' : 'Release ');
    const release = document.createElement('bdi');
    release.dir = 'ltr';
    release.textContent = version;
    status.textContent = label;
    status.append(release);
  }
}
loadDownloads().catch(() => {});
