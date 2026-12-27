// Shared by the publication step and the enhanced in-browser catalog.
export function catalog(fa) {
  const tr = (f, e) => fa ? f : e;
  const number = new Intl.NumberFormat(fa ? 'fa-IR' : 'en', { maximumFractionDigits:1 });
  const size = n => {
    const scale = n >= 1048576 ? 2 : n >= 1024 ? 1 : 0;
    return number.format(n / (1024 ** scale)) + ' ' + [tr('بایت','B'),tr('کیلوبایت','KiB'),tr('مگابایت','MiB')][scale];
  };
  const platforms = {
    windows: [tr('ویندوز','Windows'), tr('قابل حمل','Portable'), 'M3 5l8-1v7H3zM13 4l8-1v8h-8zM3 13h8v7l-8-1zM13 13h8v8l-8-1z',
      tr('محتوای ZIP را در یک پوشه استخراج و برنامه را اجرا کنید. فایل ویندوز این پیش‌نمایش امضای دیجیتال ندارد.','Extract the ZIP to one folder and run the client. This Windows preview is unsigned.')],
    android: [tr('اندروید','Android'), tr('فایل نصب','Installer'), 'M5 10a7 7 0 0 1 14 0zM5 12h14v6H5zM8 5 6 2m10 3 2-3M8 18v4m8-4v4M2 12v5m20-5v5M9 7h.1m5.9 0h.1',
      tr('فایل APK را در گوشی باز کنید. منبع و مجوزهای خواسته‌شده را پیش از تأیید نصب بررسی کنید.','Open the APK on your phone. Review the source and requested permissions before confirming installation.')],
    linux: [tr('لینوکس','Linux'), tr('قابل حمل','Portable'), 'M2 4h20v16H2zM6 9l3 3-3 3m6 0h5',
      tr('بایگانی را از حالت فشرده خارج کنید و برنامه را از همان پوشه اجرا کنید. برای اشتراک صفحه، مجوزها را بررسی کنید.','Extract the archive and run the client from that folder. Review screen sharing permissions.')],
  };
  const archNames = {x86_64:'x64', aarch64:'ARM64', armv7:'ARMv7'};
  const icon = d => '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + d + '"/></svg>';
  return { number, size, platforms, archNames, icon, tr };
}

export function packagesFor(files, os, best) {
  const order = os === 'android' ? ['aarch64','armv7','x86_64'] : ['x86_64','aarch64'];
  return files.filter(file => file.platform === os).sort((a,b) =>
    Number(b === best) - Number(a === best) || order.indexOf(a.arch) - order.indexOf(b.arch));
}
