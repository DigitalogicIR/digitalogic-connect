'use strict';
const persian = document.documentElement.lang === 'fa';
const status = document.getElementById('status');
const list = document.getElementById('downloads');
const platforms = {
  windows: persian ? 'ویندوز' : 'Windows',
  android: persian ? 'اندروید' : 'Android',
  linux: persian ? 'لینوکس' : 'Linux',
};
const architectures = {
  x86_64: 'x64',
  aarch64: 'ARM64',
  armv7: 'ARMv7',
};
const sizeFormat = new Intl.NumberFormat(persian ? 'fa-IR' : 'en', {
  maximumFractionDigits: 1,
});
const unavailable = persian ? 'فعلاً نسخه‌ای برای دانلود در دسترس نیست.' : 'No client release is available to download.';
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
  if (!response.ok) throw new Error('Release manifest unavailable');
  const { files, version, channel } = await response.json();
  if (!Array.isArray(files) || !/^[a-z0-9][a-z0-9._-]{0,62}$/.test(version)) {
    throw new Error('Invalid release manifest');
  }
  const preferred = await preferredFile();
  const groups = new Map(Object.keys(platforms).map(platform => [platform, []]));
  for (const file of files) {
    if (!file || typeof file.name !== 'string') continue;
    const asset = /^digitalogic-connect-(windows|linux|android)-(x86_64|aarch64|armv7)\.(zip|tar\.gz|apk)$/.exec(file.name);
    if (!asset || !/^[a-f0-9]{64}$/.test(file.sha256)) continue;
    const [, platform, arch, extension] = asset;
    if ({ windows: 'zip', linux: 'tar.gz', android: 'apk' }[platform] !== extension ||
        (arch === 'armv7' && platform !== 'android')) continue;
    groups.get(platform).push({ ...file, arch, recommended: file.name === preferred });
  }

  const groupsToRender = [...groups].filter(([, packages]) => packages.length);
  const recommendsDevice = ([, packages]) => packages.some(file => file.recommended);
  groupsToRender.sort((a, b) => Number(recommendsDevice(b)) - Number(recommendsDevice(a)));
  for (const [platform, packages] of groupsToRender) {
    packages.sort((a, b) => Number(b.recommended) - Number(a.recommended) ||
      Object.keys(architectures).indexOf(a.arch) - Object.keys(architectures).indexOf(b.arch));
    appendPlatform(platforms[platform], packages, version);
  }

  if (!list.childElementCount) throw new Error('No supported client packages');
  const release = document.createElement('bdi');
  release.dir = 'ltr';
  release.textContent = version;
  status.textContent = channel === 'preview'
    ? (persian ? 'نسخهٔ آزمایشی ' : 'Preview ')
    : (persian ? 'نسخهٔ ' : 'Release ');
  status.append(release);
}

function appendPlatform(platform, packages, version) {
  const card = document.createElement('li');
  card.className = 'platform-card';
  const title = document.createElement('h3');
  title.textContent = platform;
  const choices = document.createElement('ul');
  choices.className = 'file-list';
  const checksums = document.createElement('details');
  checksums.className = 'checksums';
  const caption = document.createElement('summary');
  caption.textContent = persian ? 'هش فایل‌ها (SHA-256)' : 'File checksums (SHA-256)';
  const hashes = document.createElement('dl');
  for (const file of packages) {
    const architecture = architectures[file.arch];
    const link = document.createElement('a');
    link.className = file.recommended ? 'file-link recommended' : 'file-link';
    link.href = '/downloads/' + version + '/' + file.name;
    link.title = file.name;
    link.setAttribute('aria-label', (persian ? 'دانلود ' : 'Download ') + platform + ' ' + architecture);
    const action = document.createElement('span');
    action.className = 'file-action';
    const arrow = document.createElement('span');
    arrow.setAttribute('aria-hidden', 'true');
    arrow.textContent = '↓';
    const cpu = document.createElement('bdi');
    cpu.dir = 'ltr';
    cpu.textContent = architecture;
    action.append(arrow, cpu);
    link.append(action);
    if (Number.isSafeInteger(file.bytes) && file.bytes > 0) {
      const size = document.createElement('span');
      size.className = 'size';
      size.textContent = sizeFormat.format(file.bytes / 1e6) + (persian ? ' مگابایت' : ' MB');
      link.append(size);
    }
    const item = document.createElement('li');
    item.append(link);
    if (file.recommended) {
      const match = document.createElement('p');
      match.className = 'device-match';
      match.textContent = persian ? 'سازگار با دستگاه شما' : 'Matches this device';
      item.append(match);
    }
    choices.append(item);

    const label = document.createElement('dt');
    label.textContent = architecture;
    const checksum = document.createElement('dd');
    const code = document.createElement('code');
    code.dir = 'ltr';
    code.textContent = file.sha256;
    checksum.append(code);
    hashes.append(label, checksum);
  }
  checksums.append(caption, hashes);
  card.append(title, choices, checksums);
  list.append(card);
}

loadDownloads().catch(() => { status.textContent = unavailable; });
