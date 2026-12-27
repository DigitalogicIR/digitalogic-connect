// Platform tabs adapted from DorsanDesk. The same control works in both reading directions.
// The download choice model and schema projections are adapted from NikanDesk.
// All public package data comes from our own validated release.
export function activate(tabs, index, focus) {
  tabs.forEach((tab, i) => {
    tab.setAttribute('aria-selected', String(i === index));
    tab.tabIndex = i === index ? 0 : -1;
    const panel = document.getElementById(tab.getAttribute('aria-controls'));
    panel.hidden = i !== index;
  });
  if (focus) tabs[index].focus();
}
export function schema(url, lang, version, choices, questions) {
  return {
    '@context':'https://schema.org',
    '@graph': [{
      '@type':'SoftwareApplication', '@id':url + '#software',
      name:'Digitalogic Connect', alternateName:['Digi Connect','دیجی کانکت'],
      applicationCategory:'UtilitiesApplication', applicationSubCategory:'Remote desktop',
      operatingSystem:[...new Set(choices.map(c => c.os))],
      softwareVersion:version, inLanguage:lang, url,
      downloadUrl: choices.map(c => c.url),
      softwareHelp:url + '#guide',
      hasPart:choices.map(c => ({
        '@type':'SoftwareApplication', name:c.title, softwareVersion:version,
        operatingSystem:c.os, processorRequirements:c.arch, fileSize:c.size, downloadUrl:c.url
      }))
    },{
      '@type':'FAQPage', '@id':url + '#faq',
      mainEntity: questions.map(item => ({
          "@type": "Question",
          name: item.label,
          acceptedAnswer: {
            "@type": "Answer",
            text: item.content
          }
        }))
    }]
  };
}
// Report unsupported or ambiguous devices without silently selecting an unrelated client.
export function deviceNote(ua, platform, touchPoints, info, best, tr) {
  const ipad = platform === 'MacIntel' && touchPoints > 1;
  const android = ua.match(/Android\s([\d.]+)/i);
  const system = ipad || /iPad|iPhone|iPod/i.test(ua) ? 'iOS / iPadOS' :
    /Macintosh/i.test(ua) ? 'macOS' : /CrOS/i.test(ua) ? 'ChromeOS' : '';
  if (system) return system + tr(' · برای این دستگاه نسخه‌ای منتشر نشده است.',' · No published build for this device.');
  if (info.platform === 'android' && android && !best && !/Android 10; K(?:[;)])/i.test(ua))
    return 'Android ' + android[1] + tr(' · معماری پردازنده را انتخاب کنید.',' · Choose the processor architecture.');
  if (info.platform && info.arch && !best)
    return tr('برای این معماری نسخه‌ای در دسترس نیست.','No published package for this processor.');
  return '';
}
export function setupAdvisor({files,release,best,info,openPackage,platforms,archNames,el,size,tr,icon}) {
  const noteText = deviceNote(navigator.userAgent, navigator.platform, navigator.maxTouchPoints, info, best, tr);
  if (noteText) document.getElementById('device').textContent = noteText;
  const block = document.getElementById('advisor');
  const controls = block.querySelector('.tabs');
  const title = block.querySelector('h2');
  const canonical = document.querySelector('[rel=canonical]').href;
  const labels = {windows:'Windows',linux:'Linux',android:'Android'};
  const choices = files.map(file => ({
    file,os:labels[file.platform],arch:archNames[file.arch],recommended:file===best,
    size:size(file.bytes),title:platforms[file.platform][0]+' '+archNames[file.arch],
    url:new URL(file.url,canonical).href
  }));
  const supported = Object.keys(labels).filter(os => choices.some(c => c.file.platform === os));
  const fa = document.documentElement.dir === 'rtl';
  const hints = {
    windows:tr('در تنظیمات ویندوز، «سیستم» و سپس «درباره» را باز کنید. «نوع سیستم» را با گزینه‌های روبه‌رو مقایسه کنید.',
      'Open Settings → System → About. Match the System type entry to the options here.'),
    android:tr('نوع پردازنده را در مشخصات دستگاه ببینید. فقط برای دستگاه یا شبیه‌ساز دارای پردازندهٔ x64، نسخهٔ x64 را بگیرید.',
      'Check the processor in the device specifications. Choose x64 only for an x64 device or emulator.'),
    linux:tr('در ترمینال دستور زیر را اجرا کنید. نتیجه را با معماری‌های فهرست مقایسه کنید.',
      'Run this command in a terminal and match the result to the architecture here.')
  };
  const names = {
    windows:{x86_64:'Intel / AMD · x64',aarch64:'ARM · 64-bit'},
    android:{aarch64:'arm64-v8a',armv7:'armeabi-v7a',x86_64:'x86_64'},
    linux:{x86_64:'x86_64',aarch64:'aarch64'}
  };
  const tabs = supported.map(os => {
    const tab=el('button');
    tab.id='tab-'+os;
    tab.setAttribute('role','tab');
    tab.setAttribute('aria-controls','help-'+os);
    tab.innerHTML=icon(platforms[os][2]);
    tab.append(platforms[os][0]);
    controls.append(tab);
    const panel=el('div','advice');
    panel.id='help-'+os;
    panel.setAttribute('role','tabpanel');
    panel.setAttribute('aria-labelledby',tab.id);
    const copy=el('div');
    copy.append(el('h3','',tr('تشخیص پردازنده','Identify your processor')),el('p','',hints[os]));
    if(os==='linux') copy.append(el('code','','uname -m'));
    const actions=el('div','options');
    const rows=choices.filter(c=>c.file.platform===os);
    for(const choice of rows) {
      const row=el('div','option');
      const details=el('div');
      details.append(el('bdi','',names[os][choice.file.arch]),el('small','',choice.size));
      const link=el('a',choice.recommended ? "primary" : "outline");
      link.href=choice.url;
      link.download=choice.file.name;
      link.setAttribute('aria-label',tr('دانلود ','Download ')+choice.title);
      link.innerHTML=icon('M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4');
      link.append(el('bdi','',choice.arch));
      link.onclick=e=>{
        if (!document.getElementById('transfer').showModal || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
        e.preventDefault();
        openPackage(choice.file);
      };
      row.append(details,link);
      actions.append(row);
    }
    const note=el('p','notice',platforms[os][3]);
    panel.append(copy,actions,note);
    block.append(panel);
    return tab;
  });
  const select=(index, focus)=>{
    activate(tabs,index,focus);
    try {sessionStorage.setItem('digi-connect-platform',supported[index]);} catch {}
  };
  tabs.forEach((tab,i)=>{
    tab.onclick=()=>select(i,false);
    tab.onkeydown=e=>{
      const step=fa?-1:1;
      const pos={ArrowLeft:i-step,ArrowRight:i+step,Home:0,End:tabs.length-1}[e.key];
      if(!Number.isInteger(pos))return;
      e.preventDefault();select((pos+tabs.length)%tabs.length,true);
    };
  });
  let preferred=info.platform;
  try {
    const saved=sessionStorage.getItem('digi-connect-platform');
    if(supported.includes(saved))preferred=saved;
  } catch {}
  activate(tabs,Math.max(0,supported.indexOf(preferred)),false);
  block.hidden=false;
  const help=document.querySelector('.access a');
  help.href='#advisor';
  help.onclick=()=>title.focus({preventScroll:true});
  const summary=document.getElementById('release-summary');
  const metrics=[
    [tr('سیستم‌عامل','Operating systems'),supported.length],
    [tr('معماری','Architectures'),new Set(choices.map(c=>c.arch)).size],
    [tr('بستهٔ دانلود','Client packages'),choices.length],
    [tr('بررسی فایل','File check'),'SHA-256']
  ];
  for(const [caption,value] of metrics) {
    const item=el('div');
    item.append(el('strong','',value.toLocaleString(fa?'fa-IR':'en')),el('span','',caption));
    summary.append(item);
  }
  summary.hidden=false;
  const questions=Array.from(document.querySelectorAll('#faq details'),item=>({
    label:item.querySelector('summary').textContent, content:item.querySelector('p').textContent
  }));
  const ld=document.getElementById('release-data') || el('script');
  ld.id='release-data';
  ld.type='application/ld+json';
  ld.textContent=JSON.stringify(schema(canonical,fa?'fa-IR':'en',release.version,choices,questions));
  document.head.append(ld);
}
