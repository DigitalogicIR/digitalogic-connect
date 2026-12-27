// Public endpoints and access policy from CONNECT.md and ops/connect/install-server.sh.
const fa = document.documentElement.lang === 'fa';
const labels = fa ? {
  title: 'راهنمای اتصال در شبکه‌های سازمانی',
  intro: 'برای اتصال با شناسه، از مدیر شبکه بخواهید دسترسی خروجی به مقصدهای زیر را بررسی کند. سرویس فقط شبکه‌های مجاز را می‌پذیرد. اگر پیام «آماده نیست» می‌بینید، دریافت پاسخ روی UDP را هم بررسی کنید. باز بودن درگاه TCP به‌تنهایی کافی نیست.',
  id: 'یافتن دستگاه با شناسه',
  relay: 'رله، در صورت برقرار نشدن ارتباط مستقیم',
  lan: 'اتصال با نشانی محلی',
  lanInfo: 'دسترسی مستقیم را فقط روی دستگاه مقصد و در شبکهٔ محلی مطمئن یا شبکهٔ خصوصی رمزنگاری‌شده فعال کنید. این درگاه را روی اینترنت باز نکنید. ارتباط مستقیم با نشانی ممکن است رمزنگاری نشود.',
  consent: 'پیش از پذیرش درخواست، هویت پشتیبان و مجوزهای جلسه را بررسی کنید. وضعیت رمزنگاری را در نشانگر اتصال ببینید و پس از پایان کار، اتصال را ببندید.',
  summary: 'دیجی کانکت | راهنمای مدیر شبکه',
  copy: 'کپی راهنما برای مدیر شبکه',
  copied: 'راهنما کپی شد.',
  manual: 'متن زیر را انتخاب و کپی کنید.'
} : {
  title: 'Connecting on a managed network',
  intro: 'For connections by ID, ask your network administrator to check outbound access to these destinations. Only approved networks can register. If the client says “Not ready”, check that UDP replies can reach it. A successful TCP check alone is insufficient.',
  id: 'Device lookup by ID',
  relay: 'Relay when a direct connection fails',
  lan: 'Local address access',
  lanInfo: 'Enable direct access on the receiving device only on a trusted LAN or encrypted private network. Keep this port off the public internet. Sessions by address may be unencrypted.',
  consent: 'Before accepting, verify the support person and review session permissions. Check the connection indicator for encryption and disconnect when support ends.',
  summary: 'Digi Connect | Network administrator guide',
  copy: 'Copy guide for IT',
  copied: 'Guide copied.',
  manual: 'Select and copy the text below.'
};

const services = [
  [labels.id, 'id.connect.digitalogic.ir', 'TCP 21115 · TCP/UDP 21116'],
  [labels.relay, 'relay.connect.digitalogic.ir', 'TCP 21117']
];
const localPort = fa ? 'درگاه پیش‌فرض' : 'default port';
const direct = 'TCP 21118';

function add(parent, tag, text, className) {
  const element = document.createElement(tag);
  if (text) element.textContent = text;
  if (className) element.className = className;
  parent.append(element);
  return element;
}

function networkGuide(section) {
  const panel = add(section, 'details', '', 'network-guide');
  panel.id = 'network';
  add(panel, 'summary', labels.title);
  add(panel, 'p', labels.intro);
  const routes = add(panel, 'dl');
  for (const [label, host, ports] of services) {
    const row = add(routes, 'div');
    add(row, 'dt', label);
    add(row, 'dd', host).dir = 'ltr';
    add(row, 'dd', ports).dir = 'ltr';
  }
  const lan = add(panel, 'p');
  const title = add(lan, 'strong', labels.lan + ' (' + localPort + ' ');
  add(title, 'bdi', direct).dir = 'ltr';
  title.append(')');
  lan.append(' — ' + labels.lanInfo);
  add(panel, 'p', labels.consent);
  const actions = add(panel, 'div', '', 'network-actions');
  const button = add(actions, 'button', labels.copy, 'ghost');
  button.type = 'button';
  const status = add(actions, 'span');
  status.setAttribute('role', 'status');
  const fallback = add(panel, 'textarea');
  fallback.setAttribute('aria-label', labels.summary);
  fallback.readOnly = true;
  fallback.hidden = true;
  fallback.rows = 7;

  // Copy only the documented settings, never device identifiers or session data.
  const text = [
    labels.summary, labels.intro,
    ...services.map(row => row.join('\n')),
    labels.lan + ' (' + localPort + ' ' + direct + ')\n' + labels.lanInfo,
    labels.consent
  ].join('\n\n');
  button.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(text);
      fallback.hidden = true;
      status.textContent = labels.copied;
    } catch {
      fallback.value = text;
      fallback.hidden = false;
      status.textContent = labels.manual;
      fallback.focus();
      fallback.select();
    }
  });
  if (location.hash === '#network') {
    panel.open = true;
    panel.scrollIntoView();
  }
}

const section = document.querySelector('section.routes');
if (section) networkGuide(section);
