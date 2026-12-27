<script setup>
import graphic from '../../../web/devices.svg?url'
import { catalog } from '../../../web/catalog.mjs'
import { schema } from '../../../web/advisor.mjs'
import { watchDevice, recommended } from '../../shared/device.mjs'
import { sections, routeTo, origin } from '../../shared/routes.mjs'

const devices = new URL(graphic,origin).pathname
const route = useRoute()
const parts = route.path.split('/').filter(Boolean)
const lang = parts[0] === 'en' ? parts.shift() : 'fa'
const fa = lang === 'fa', section = parts[0] || '', home = !section
if (parts.length > 1 || !sections.includes(section)) throw createError({statusCode:404})
const { tr, number, platforms, archNames, size } = catalog(fa)
const to = key => routeTo(lang,key)
const labels = {
  features:tr('امکانات','Features'),download:tr('دانلود برنامه','Downloads'),guide:tr('راهنمای اتصال','Guide'),
  network:tr('تنظیمات شبکه','Network'),releases:tr('جزئیات انتشار','Releases'),help:tr('عیب‌یابی','Troubleshooting'),
  enterprise:tr('سازمانی','For teams'),cooperation:tr('همکاری','Partnerships')
}
const brand = tr('دیجی کانکت','Digi Connect')
const title = (home ? tr('دانلود و کنترل دسکتاپ از راه دور','Remote desktop and downloads') : labels[section]) + ' | ' + brand
const description = tr('دانلود دیجی کانکت دیجیتالاجیک برای ویندوز، اندروید و لینوکس. اتصال با شناسه یا نشانی محلی، راهنمای نصب و بررسی فایل.','Digi Connect by Digitalogic for Windows, Android and Linux. Connect by ID or local address, set up devices and verify downloads.')
const { data:release, refresh } = await useFetch('/api/release',{key:'catalog',retry:0})
const device = ref(), transfer = ref()
const files = computed(() => release.value?.files || [])
const best = computed(() => device.value && recommended(files.value,device.value))
let detection
onMounted(() => {
  detection = watchDevice(value => { device.value = value })
  if (home && location.hash === '#network') navigateTo(to('network'))
})
onBeforeUnmount(() => detection?.stop())
const features = [
  ['i-lucide-monitor-smartphone',tr('از گوشی تا رایانه','Across devices'),tr('از گوشی اندرویدی به رایانهٔ محل کار وصل شوید.','Reach your desktop from an Android phone.'),'download'],
  ['i-lucide-fingerprint',tr('اتصال با شناسه','Device ID'),tr('با شناسهٔ دستگاه، بدون نیاز به IP ثابت.','Use a device ID without a fixed IP address.'),'guide'],
  ['i-lucide-folder-sync',tr('انتقال فایل','File transfer'),tr('فایل‌ها را بین دو دستگاه جابه‌جا کنید.','Move files between devices.'),'guide'],
  ['i-lucide-cable',tr('شبکهٔ محلی','Local network'),tr('با نشانی محلی به سیستم کناری وصل شوید.','Connect directly by local address.'),'network'],
  ['i-lucide-archive',tr('اجرای قابل حمل','Portable desktop'),tr('نسخهٔ ویندوز یا لینوکس را از پوشهٔ خودش اجرا کنید.','Run Windows or Linux builds from a folder.'),'download'],
  ['i-lucide-file-check-2',tr('بررسی اصالت فایل','File verification'),tr('فایل دانلودشده را بدون بارگذاری مقایسه کنید.','Check a saved file locally without uploading it.'),'releases']
]
const compare = [
  [tr('شناسهٔ دستگاه','Device ID'),tr('پشتیبانی از راه دور','Remote support'),tr('اتصال مستقیم پس از یافتن دستگاه','Direct after discovery')],
  [tr('نشانی محلی','LAN address'),tr('دو دستگاه در یک شبکه','On the same network'),tr('مستقیم، با احتمال نبود رمزنگاری','Direct, possibly unencrypted')],
  [tr('رله','Relay'),tr('وقتی اتصال مستقیم ممکن نیست','Direct route unavailable'),tr('از طریق سرور واسط','Via a relay server')]
]
const questions = [
  [tr('کدام نسخه را بگیرم؟','Which version should I choose?'),tr('در ویندوز «نوع سیستم» را در بخش «درباره» ببینید. در لینوکس uname -m را اجرا کنید. برای اندروید، معماری پردازنده را در مشخصات گوشی بررسی کنید.','Check System type in Windows or run uname -m on Linux. For Android, check the processor specifications.')],
  [tr('نسخهٔ مک، آیفون یا مرورگر هم دارید؟','Can I use a Mac, iPhone or browser?'),tr('این انتشار برای ویندوز، لینوکس و اندروید است. اتصال از داخل برنامه انجام می‌شود.','This release supports Windows, Linux and Android. Connections run inside the client.')],
  [tr('دانلود متوقف شده، چه کنم؟','What if a download stops?'),tr('فضای خالی و اینترنت را بررسی کنید و «تلاش دوباره» را بزنید. فایل دانلود مستقیم را در «بررسی فایل روی دستگاه» مقایسه کنید.','Check free space and connectivity, then retry. Compare direct downloads using Check a local file.')],
  [tr('چرا دستگاه آماده نیست؟','Why is the device not ready?'),tr('ثبت شناسه به شبکه‌های مجاز محدود است. در تنظیمات شبکه، مسیر رفت و برگشت سرویس شناسه را بررسی کنید.','Only approved networks can register. Check the ID service and its return path under Network.')],
  [tr('چطور ارتباط را قطع کنم؟','How do I disconnect?'),tr('از پنجرهٔ اتصال، جلسه را پایان دهید. برای غیرفعال‌کردن دسترسی دائمی، تنظیمات امنیت را باز کنید.','End the session in the connection window. Open Security to disable unattended access.')]
].map(([label,content])=>({label,content}))
const url = origin + to(section)
useHead(() => ({
  htmlAttrs:{lang,dir:fa?'rtl':'ltr'},title,
  link:[
    {rel:'canonical',href:url},
    ...['fa','en','x-default'].map(hreflang=>({rel:'alternate',hreflang,href:origin+routeTo(hreflang==='en'?'en':'fa',section)})),
    {rel:'preload',as:'font',type:'font/woff2',crossorigin:'anonymous',href:'https://media.digitalogic.ir/2026/07/yekanbakh-vf/YekanBakh'+(fa?'FaNum':'')+'-VF.woff2'}
  ],
  script:(home || section==='download') && release.value ? [{
    key:'ld-software',type:'application/ld+json',
    innerHTML:JSON.stringify(schema(url,lang,release.value.version,files.value.map(f=>({
      os:platforms[f.platform][0],url:origin+f.url,title:f.name,arch:archNames[f.arch],size:size(f.bytes)
    })),questions))
  }] : []
}))
useSeoMeta({ description: (home?'':labels[section]+' • ')+description, ogTitle:title,ogDescription:description,ogUrl:url,
  ogImage:origin+'/icon.png',ogType:'website',ogLocale:fa?'fa_IR':'en_US',twitterCard:'summary' })
const metrics = computed(()=>[
  ['i-lucide-laptop', number.format(new Set(files.value.map(f=>f.platform)).size),tr('سیستم‌عامل','Platforms')],
  ['i-lucide-boxes', number.format(files.value.length),tr('بستهٔ دانلود','Packages')],
  ['i-lucide-cpu',number.format(new Set(files.value.map(f=>f.arch)).size),tr('معماری پردازنده','Architectures')],
  ['i-lucide-shield-check','SHA-256',tr('بررسی فایل','Verification')]
])
const solutions = [
  ['i-lucide-headset',tr('پشتیبانی مشتریان','Support customers'),'help'],
  ['i-lucide-briefcase-business',tr('دورکاری','Remote work'),'guide'],
  ['i-lucide-server',tr('مدیریت شبکه','IT management'),'network'],
  ['i-lucide-users',tr('تیم‌های خدماتی','Service teams'),'cooperation']
]
</script>
<template>
  <div>
    <a class="skip" href="#main">{{ tr('رفتن به محتوا','Skip to content') }}</a>
    <PortalHeader v-bind="{fa,lang,section,labels}"/>
    <main id="main" class="wrap">
      <template v-if="home">
        <section class="hero">
          <div class="heroCopy">
            <div class="identity"><img :src="'/icon.png'" alt="" width="34" height="34"><bdi>Digitalogic Connect</bdi></div>
            <h1>{{ brand }}<br><em>{{ tr('دسکتاپ از راه دور','Remote desktop') }}</em></h1>
            <p>{{ tr('از گوشی یا رایانه به دستگاه دیگری وصل شوید، صفحه‌اش را ببینید و فایل جابه‌جا کنید.','Connect from your computer or phone to view another screen and transfer files.') }}</p>
            <div class="actions">
              <a class="action bright" href="#download" @click="best && ($event.preventDefault(),transfer.open(best))">
                <UIcon name="i-lucide-download"/>{{ best ? tr('دانلود برای ','Get for ')+platforms[best.platform][0] : tr('دانلود برنامه','Get Digi Connect') }}
              </a>
              <a class="ghost" href="#guide"><UIcon name="i-lucide-circle-play"/>{{ tr('راهنمای اتصال','How to connect') }}</a>
            </div>
            <div class="heroLinks"><a v-for="(os,key) in platforms" :key="key" :href="to('download')+'?os='+key+'#download'">{{ os[0] }}</a></div>
          </div>
          <div class="art"><div class="orbit"/><img :src="devices" fetchpriority="high" width="680" height="484" alt=""></div>
        </section>
        <div v-if="release" class="metrics slab">
          <div v-for="row in metrics" :key="row[2]" class="withIcon">
            <UIcon :name="row[0]"/><div><bdi>{{ row[1] }}</bdi><small>{{ row[2] }}</small></div>
          </div>
        </div>
      </template>
      <template v-if="home || section==='download'">
        <Delivery v-bind="{fa,lang,release,device,best}" :full="!home" @open="transfer.open($event)" @retry="refresh()" @choose-role="detection?.select($event)"/>
        <TransferDialog ref="transfer" :fa="fa"/>
      </template>
      <section v-if="home || section==='features'" id="features" class="blocky">
        <div class="heading"><span class="over">{{ tr('امکانات دیجی کانکت','Digi Connect features') }}</span>
          <component :is="home?'h2':'h1'">{{ tr('یک میز کار، چند دستگاه','One workspace across devices') }}</component>
        </div>
        <div class="row g-3">
          <div v-for="feature in features" :key="feature[1]" class="col-12 col-sm-6 col-lg-4">
            <NuxtLink class="slab feature" :to="to(feature[3])">
              <UIcon class="tileIcon" :name="feature[0]"/><h3>{{ feature[1] }}</h3><p>{{ feature[2] }}</p>
              <UIcon class="arrow" name="i-lucide-arrow-up-right"/>
            </NuxtLink>
          </div>
        </div>
      </section>
      <Walkthrough v-if="['','guide','download'].includes(section)" :fa="fa" :lang="lang" :full="section==='guide'"/>
      <section v-if="['','features','guide'].includes(section)" id="compare" class="blocky">
        <h2 class="heading">{{ tr('مقایسهٔ روش‌های اتصال','Compare connection methods') }}</h2>
        <div class="slab matrix">
          <table><thead><tr><th>{{ tr('روش','Method') }}</th><th>{{ tr('کاربرد','Best for') }}</th><th>{{ tr('مسیر ارتباط','Route') }}</th></tr></thead>
          <tbody><tr v-for="item in compare" :key="item[0]"><th scope="row">{{ item[0] }}</th><td>{{ item[1] }}</td><td>{{ item[2] }}</td></tr></tbody></table>
        </div>
      </section>
      <section v-if="home || section==='features'" class="blocky banner">
        <div><h2>{{ tr('دیجی کانکت برای تیم‌ها','Digi Connect for teams') }}</h2>
          <div class="actions"><NuxtLink :to="to('enterprise')" class="action bright">{{ labels.enterprise }}<UIcon class="arrow" name="i-lucide-arrow-up-right"/></NuxtLink>
            <NuxtLink :to="to('cooperation')" class="ghost">{{ labels.cooperation }}</NuxtLink></div>
        </div>
        <div class="solutions"><NuxtLink v-for="row in solutions" :key="row[1]" :to="to(row[2])"><UIcon :name="row[0]"/>{{ row[1] }}</NuxtLink></div>
      </section>
      <Resources v-if="['network','releases','enterprise','cooperation','help'].includes(section)" v-bind="{fa,lang,section,labels,release}"/>
      <section v-if="['','guide','download','help'].includes(section)" id="faq" class="blocky faq">
        <div><h2>{{ tr('پرسش‌های متداول','Common questions') }}</h2>
          <NuxtLink class="textLink" :to="to('help')">{{ labels.help }} <UIcon class="arrow" name="i-lucide-arrow-up-right"/></NuxtLink>
        </div>
        <UAccordion class="slab questions" :items="questions" :ui="{trigger:'py-5 text-start font-bold text-base cursor-pointer',body:'text-base leading-loose pb-5'}"/>
      </section>
      <section v-if="['','download','releases'].includes(section)" id="cli" class="slab blocky line">
        <div class="withIcon"><UIcon class="tileIcon" name="i-lucide-terminal"/><h3>{{ tr('دانلود با خط فرمان','Command-line downloads') }}</h3></div>
        <div class="actions" dir="ltr"><a href="/get-connect.ps1" download class="outlineBtn">PowerShell <UIcon name="i-lucide-download"/></a>
          <a href="/get-connect.sh" download class="outlineBtn">Linux / Android <UIcon name="i-lucide-download"/></a></div>
      </section>
    </main>
    <footer><div class="wrap">
      <div class="footerGrid"><div><NuxtLink :to="to('')" class="withIcon"><img :src="'/icon.png'" alt="" width="36" height="36"><b>{{ brand }}</b></NuxtLink>
        <a href="https://digitalogic.ir/">{{ tr('دیجیتالاجیک','Digitalogic') }}</a></div>
        <div v-for="group in [['download','releases','features'],['guide','network','help'],['enterprise','cooperation']]" :key="group[0]"><NuxtLink v-for="key in group" :key="key" :to="to(key)">{{ labels[key] }}</NuxtLink></div>
      </div>
      <div class="line bottom"><a href="https://digitalogic.ir/app/">{{ tr('اپلیکیشن دیجیتالاجیک','Digitalogic App') }}</a>
        <a href="https://digitalogic.ir/our-contacts/">{{ tr('تماس با ما','Contact') }}</a>
        <a href="https://github.com/DigitalogicIR/digitalogic-connect/tree/connect/stable" dir="ltr">RustDesk · AGPL-3.0</a></div>
    </div></footer>
  </div>
</template>
