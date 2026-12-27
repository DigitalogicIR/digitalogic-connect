import { catalog, packagesFor } from './catalog.mjs?v=1227c';
import { readManifest, identify, receive } from './transfer.mjs?v=1227';
import { mountCheck } from './check.mjs?v=1227';

const $ = id => document.getElementById(id);
const fa = document.documentElement.lang === 'fa';
const { number, size, platforms, archNames, icon, tr } = catalog(fa);
const el = (tag, cls, text) => {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (text) node.textContent = text;
  if (tag === 'bdi') node.dir = 'ltr';
  return node;
};
const themes = [
  ['', tr('هماهنگ با دستگاه','System'), 'M2 4h20v13H2zM8 21h8m-4-4v4'],
  ['light', tr('روشن','Light'), 'M17 12a5 5 0 1 1-10 0 5 5 0 0 1 10 0M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1 1m12 12 1 1M5 19l1-1M18 6l1-1'],
  ['dark', tr('تیره','Dark'), 'M20 15a9 9 0 0 1-11-11 9 9 0 1 0 11 11Z'],
];
let theme = 0;
try { theme = Math.max(0, themes.findIndex(item => item[0] === localStorage.getItem('connect-theme'))); } catch {}
function paint() {
  const [key, name, path] = themes[theme];
  if (key) document.documentElement.dataset.theme = key;
  else delete document.documentElement.dataset.theme;
  $('theme').innerHTML = icon(path);
  const title = name + ' · ' + tr('تغییر به ','Switch to ') + themes[(theme+1)%3][1];
  $('theme').setAttribute('aria-label',title);
  $('theme').title = title;
  $('theme').hidden = false;
}
paint();
$('theme').onclick = () => {
  theme = (theme+1)%3;
  paint();
  try { localStorage.setItem('connect-theme', themes[theme][0]); } catch {}
};
$('share').hidden = !navigator.share && !navigator.clipboard?.writeText;
let toast;
$('share').onclick = async () => {
  const url = document.querySelector('[rel=canonical]').href;
  try {
    if (navigator.share) return await navigator.share({title:document.title,url});
    await navigator.clipboard.writeText(url);
    $('toast').textContent = tr('پیوند کپی شد.','Link copied.');
  } catch (e) {
    if (e.name === 'AbortError') return;
    $('toast').textContent = url;
  }
  $('toast').hidden = false;
  clearTimeout(toast);
  toast = setTimeout(() => { $('toast').hidden = true; },4000);
};

const dialog = $('transfer');
let active, objectURL, disposeCheck;
function dispose() {
  active?.abort();
  active = undefined;
  disposeCheck?.();
  $('send').onclick = null;
  if (objectURL) URL.revokeObjectURL(objectURL);
  objectURL = undefined;
  $('save').removeAttribute('href');
}
dialog.querySelector('.close').onclick = () => dialog.close();
dialog.addEventListener('close', dispose);
window.addEventListener('pagehide', event => { if (!event.persisted) dispose(); });
$('cancel').onclick = () => active?.abort();

function openPackage(file) {
  if (dialog.open) return;
  const {platform,arch,sha256,bytes,name,url} = file;
  const [os,,,guide] = platforms[platform];
  $('selected').replaceChildren(os + ' · ', el('bdi','',archNames[arch]));
  $('filename').textContent = name;
  $('instructions').textContent = guide;
  $('meter').hidden = $('cancel').hidden = $('save').hidden = $('send').hidden = true;
  $('direct').href = url;
  $('direct').download = $('save').download = name;
  $('direct').hidden = false;
  $('start').hidden = !(globalThis.crypto?.subtle && globalThis.ReadableStream && URL.createObjectURL);
  $('start').querySelector('span').textContent = tr('دریافت و بررسی','Download & verify') + ' · ' + size(bytes);
  $('result').textContent = $('start').hidden ? tr('پس از دانلود مستقیم، هش فایل را مقایسه کنید.','After downloading directly, compare the checksum.') : '';
  const checker = dialog.querySelector('.file-check');
  checker.open = false;
  disposeCheck = mountCheck(checker,bytes,sha256);
  $('start').onclick = () => transfer(file);
  dialog.showModal();
  dialog.scrollTop = 0;
  ($('start').hidden ? $('direct') : $('start')).focus({preventScroll:true});
}
async function transfer(file) {
  if (active || objectURL) return;
  const ctrl = active = new AbortController();
  const total = file.bytes;
  let timer, timedOut = false;
  const progress = n => {
    clearTimeout(timer);
    timer = setTimeout(() => { timedOut = true; ctrl.abort(); },45000);
    $('meter').querySelector('progress').max = total;
    $('meter').querySelector('progress').value = n;
    $('amount').textContent = number.format(Math.floor(100*n/total)) + tr('٪ · ','% · ') + size(n) + tr(' از ',' of ') + size(total);
  };
  $('start').hidden = $('direct').hidden = true;
  $('meter').hidden = $('cancel').hidden = false;
  $('result').textContent = tr('در حال دریافت فایل…','Downloading…');
  $('cancel').focus();
  progress(0);
  try {
    const blob = await receive(file, ctrl.signal, progress, () => {
      $('result').textContent = tr('در حال بررسی فایل…','Verifying file…');
    });
    if (active !== ctrl || ctrl.signal.aborted) return;
    objectURL = URL.createObjectURL(blob);
    $('save').href = objectURL;
    $('save').hidden = false;
    $('result').textContent = tr('حجم و هش فایل تأیید شد. فایل را ذخیره کنید.','Size and SHA-256 verified. Save your file.');
    $('save').focus();
    if (navigator.canShare && navigator.share && globalThis.File) {
      try {
        const payload = { files:[new File([blob],file.name,{type:blob.type})] };
        if (navigator.canShare(payload)) {
          $('send').hidden = false;
          $('send').onclick = () => navigator.share(payload).catch(e => {
            if (e.name !== 'AbortError' && $('save').download === file.name)
              $('result').textContent = tr('اشتراک‌گذاری ممکن نشد. فایل را ذخیره کنید.','Sharing failed. Save the file instead.');
          });
        }
      } catch {}
    }
  } catch (e) {
    if (active !== ctrl) return;
    const mismatch = ['Mismatch','Overflow','Incomplete file','Unexpected response'].includes(e.message);
    $('result').textContent = mismatch ? tr('فایل با مشخصات انتشار مطابقت ندارد. ذخیره نشد.','File differs from the release. Nothing was saved.') :
      timedOut ? tr('دریافت متوقف شد. دوباره تلاش کنید.','Transfer stalled. Try again.') :
      ctrl.signal.aborted ? tr('دریافت لغو شد.','Download cancelled.') : tr('ارتباط برقرار نشد. دوباره تلاش کنید.','Connection failed. Try again.');
    $('meter').hidden = true;
    $('start').querySelector('span').textContent = tr('تلاش دوباره','Try again');
    $('start').hidden = false;
    $('direct').hidden = mismatch;
    $('start').focus();
  } finally {
    clearTimeout(timer);
    if (active === ctrl) {
      active = undefined;
      $('cancel').hidden = true;
    }
  }
}

async function device() {
  let hints;
  try {
    hints = await Promise.race([navigator.userAgentData?.getHighEntropyValues(['architecture','bitness','wow64']),
      new Promise(resolve => setTimeout(resolve,900))]);
  } catch {}
  return identify(navigator.userAgent,hints);
}
function display(release, files, info) {
  const best = files.find(f => f.platform === info.platform && f.arch === info.arch);
  const osList = Object.keys(platforms);
  osList.sort((a,b) => Number(b===info.platform) - Number(a===info.platform));
  const content = document.createDocumentFragment();
  for (const os of osList) {
    const rows = packagesFor(files, os, best);
    if (!rows.length) continue;
    const match = rows.includes(best);
    const [label,kind,path,guide] = platforms[os];
    const card = el('article','platform' + (match ? ' match' : ''));
    const title = el('div','os');
    title.innerHTML = icon(path);
    const heading = el('div');
    heading.append(el('h3','',label),el('small','',kind + ' · ' + rows[0].ext.toUpperCase()));
    title.append(heading);
    if (match) title.append(el('span','tag',tr('پیشنهاد دستگاه','Suggested')));
    card.append(title);
    for (const file of rows) {
      const row = el('a','file');
      row.href = file.url;
      row.download = file.name;
      row.title = file.name;
      row.setAttribute('aria-label',tr('دانلود ','Download ') + label + ' ' + archNames[file.arch] + ' · ' + size(file.bytes));
      if (file === best) row.setAttribute('aria-current','true');
      row.append(el('bdi','',archNames[file.arch]),el('span','',size(file.bytes)));
      row.insertAdjacentHTML('beforeend',icon('M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4'));
      row.onclick = e => {
        if (!dialog.showModal || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
        e.preventDefault();
        openPackage(file);
      };
      card.append(row);
    }
    const help = el('details');
    help.append(el('summary','',tr('راهنمای اجرا','How to run')),el('p','',guide));
    card.append(help);
    content.append(card);
  }
  $('downloads').replaceChildren(content);
  $('status').replaceChildren(release.channel === 'preview' ? tr('نسخهٔ آزمایشی ','Preview ') : tr('نسخهٔ ','Release '),el('bdi','',release.version));
  $('manifest').hidden = true;
  // Enhanced guidance must never block the native package links.
  import('./advisor.mjs?v=1227c').then(({setupAdvisor}) => {
    const ordered = osList.flatMap(os => packagesFor(files, os, best));
    setupAdvisor({files:ordered,release,best,info,openPackage,platforms,archNames,el,size,tr,icon});
  }).catch(() => { $('advisor').hidden = true; });
  const label = platforms[info.platform]?.[0];
  if (best) {
    $('device').replaceChildren(tr('پیشنهاد برای این دستگاه','Suggested for this device')+' · ',el('bdi','',archNames[best.arch]),' · '+size(best.bytes));
    $('quick').querySelector('span').textContent = tr('دانلود برای ','Download for ') + label;
    if (dialog.showModal) $('quick').onclick = e => { e.preventDefault(); openPackage(best); };
  } else {
    $('device').textContent = label && files.some(f=>f.platform===info.platform) ?
      label + tr(' · معماری پردازنده را انتخاب کنید.',' · Choose the processor architecture.') :
      tr('ویندوز، اندروید و لینوکس','Windows, Android and Linux');
  }
}
async function load() {
  $('retry').hidden = true;
  // Hide the publication snapshot while checking. A resolved but invalid manifest
  // must never silently reactivate the previous release.
  const snapshot = $('downloads').querySelector('.snapshot-link');
  if (snapshot) $('downloads').hidden = true;
  let receivedManifest = false;
  $('status').textContent = tr('در حال بررسی نسخه‌ها…','Checking releases…');
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(),12000);
  try {
    const [response, info] = await Promise.all([
      fetch('/downloads/manifest.json',{cache:'no-store',credentials:'omit',signal:controller.signal,redirect:'error'}), device()
    ]);
    if (!response.ok) throw Error();
    receivedManifest = true;
    const release = await response.json();
    if (!['preview','stable'].includes(release?.channel)) throw Error('Unknown release channel');
    const files = readManifest(release);
    if (files.length !== release.files.length || typeof release.commit !== 'string' ||
        !/^[a-f0-9]{40}$/.test(release.commit)) throw Error('Incomplete or ambiguous release');
    display(release,files,info);
  } catch {
    if (receivedManifest) {
      $('downloads').replaceChildren();
      document.getElementById('release-data')?.remove();
    }
    $('status').textContent = !receivedManifest && snapshot ?
      tr('بررسی نسخهٔ فعلی ممکن نشد. فهرست زیر ممکن است قدیمی باشد.','Could not check the current release. The list below may be outdated.') :
      tr('فهرست دانلود در دسترس نیست.','Download list unavailable.');
    $('retry').hidden = false;
  } finally { clearTimeout(timer); $('downloads').hidden = false; }
}
$('retry').onclick = load;
load();
