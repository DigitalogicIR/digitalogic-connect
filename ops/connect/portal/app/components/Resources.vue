<script setup>
import { routeTo } from '../../shared/routes.mjs'
const props = defineProps(['fa','lang','section','labels','release'])
const tr = (f,e) => props.fa ? f : e
const to = key => routeTo(props.lang,key)
const endpoints = [
  { title:tr('شناسهٔ دستگاه','Device ID'),host:'id.connect.digitalogic.ir',ports:['TCP 21115','TCP/UDP 21116'] },
  { title:tr('رله','Relay'),host:'relay.connect.digitalogic.ir',ports:['TCP 21117'] },
  { title:tr('اتصال محلی','Direct LAN'),host:tr('نشانی محلی مقصد','Destination LAN address'),ports:['TCP 21118'] }
]
const guidance = tr('ثبت شناسه به شبکه‌های مجاز محدود است. پاسخ UDP باید از همان نشانی سرور برگردد. درگاه محلی را روی اینترنت باز نکنید. اتصال با نشانی محلی ممکن است رمزنگاری نشده باشد.','Registration is restricted to approved networks. UDP replies must come from the advertised server address. Keep the LAN port off the internet. Direct IP sessions may be unencrypted.')
const networkText = endpoints.map(x=>x.title+' — '+x.host+' · '+x.ports.join(', ')).join('\n') + '\n' + guidance
const issues = [
 [tr('برنامه آماده نیست','Client not ready'),tr('در هر دو دستگاه وضعیت شبکه را ببینید. در شبکهٔ سازمانی، مسیر رفت و برگشت UDP روی درگاه ۲۱۱۱۶ و دسترسی شبکه به سرویس شناسه را بررسی کنید.','Check both network connections. Have IT check bidirectional UDP on 21116 and access to the ID service.'),'network'],
 [tr('اتصال با شناسه برقرار نمی‌شود','ID connection fails'),tr('شناسه را دوباره از دستگاه مقصد بخوانید. برنامه باید روی آن دستگاه باز باشد. اگر ارتباط مستقیم برقرار نیست، دسترسی به رله را بررسی کنید.','Read the ID from the other device again and check that its client is open. If a direct session fails, check relay access.'),'guide'],
 [tr('فایل باز نمی‌شود','Package will not open'),tr('معماری دستگاه را بررسی کنید و در پنجرهٔ دانلود، فایل را با هش همین نسخه بسنجید. بایگانی را پیش از اجرا کامل استخراج کنید.','Check the processor type. Compare the local file in the download dialog, then extract the entire archive before starting the app.'),'download'],
 [tr('تصویر دیده نمی‌شود','No picture'),tr('روی دستگاه مقصد، دسترسی اشتراک صفحه را در تنظیمات سیستم بررسی کنید و دوباره متصل شوید.','Review screen capture settings on the destination device and reconnect.'),'guide']
]
const issue = ref(0), result = ref(''), testing = ref(false)
async function testCatalog() {
  testing.value = true
  try {
    const data = await $fetch('/api/release',{ timeout:8000, retry:0 })
    result.value = data.version + ' · ' + tr('فهرست دانلود در دسترس است.','Download catalog reachable.')
  } catch { result.value = tr('فهرست دانلود در دسترس نیست.','Download catalog unavailable.') }
  finally { testing.value = false }
}
const roles = props.section === 'enterprise'
 ? [tr('پشتیبانی داخلی','Help desk'),tr('مدیریت شبکه','IT operations'),tr('دورکاری','Remote work')]
 : [tr('فروش و خدمات','Sales and service'),tr('توسعهٔ نرم‌افزار','Software development'),tr('همکاری سازمانی','Enterprise partnership')]
const role = ref(roles[0]), count = ref('۱–۱۰'), note = ref(''), copied = ref('')
const draft = computed(()=>[props.labels[props.section]+' · Digi Connect',role.value, tr('دستگاه‌ها','Devices')+' '+count.value,note.value].join('\n'))
async function copy(text) {
  try { await navigator.clipboard.writeText(text); copied.value = tr('کپی شد','Copied') }
  catch { copied.value = text }
}
const transfer = ref()
const revision = 'https://github.com/DigitalogicIR/digitalogic-connect/commit/'
</script>
<template>
  <section class="blocky">
    <div class="heading"><span class="over">Digi Connect</span><h1>{{ labels[section] }}</h1></div>
    <template v-if="section==='network'">
      <div id="network" class="cards three">
        <article v-for="endpoint in endpoints" :key="endpoint.host" class="slab stack">
          <UIcon class="tileIcon" name="i-lucide-network"/><h3>{{ endpoint.title }}</h3>
          <bdi>{{ endpoint.host }}</bdi><div class="actions"><bdi v-for="port in endpoint.ports" :key="port" class="pill">{{ port }}</bdi></div>
        </article>
      </div>
      <div class="slab stack mt-5"><p>{{ guidance }}</p>
        <div class="actions"><button class="action" @click="copy(networkText)"><UIcon name="i-lucide-copy"/>{{ tr('کپی برای مدیر شبکه','Copy for IT') }}</button>
          <NuxtLink class="textLink" :to="to('help')">{{ labels.help }}</NuxtLink></div>
      </div>
    </template>
    <template v-else-if="section==='help'">
      <div class="slab lesson">
        <div class="steps"><button v-for="(row,i) in issues" :key="row[0]" :aria-pressed="issue===i" @click="issue=i"><UIcon name="i-lucide-circle-help"/>{{ row[0] }}</button></div>
        <div class="mini stack"><h3>{{ issues[issue][0] }}</h3><p>{{ issues[issue][1] }}</p>
          <NuxtLink class="textLink" :to="to(issues[issue][2])">{{ labels[issues[issue][2]] }}</NuxtLink>
        </div>
      </div>
      <div class="slab line mt-5"><button class="outlineBtn" :disabled="testing" @click="testCatalog"><UIcon name="i-lucide-activity"/>{{ tr('آزمایش سرویس دانلود','Check download service') }}</button><bdi role="status">{{ result }}</bdi>
        <a class="textLink" href="https://digitalogic.ir/our-contacts/">{{ tr('تماس با پشتیبانی','Contact support') }}</a>
      </div>
    </template>
    <div v-else-if="section==='releases'" class="slab stack">
      <template v-if="release">
        <div class="line"><h2><bdi>{{ release.version }}</bdi></h2><bdi class="pill">{{ release.channel }}</bdi></div>
        <a :href="revision+release.commit" class="textLink filename" dir="ltr">{{ release.commit }}</a>
        <a v-for="f in release.files" :key="f.name" class="file" :href="f.url" download dir="ltr" @click.exact.prevent="transfer.open(f)"><bdi>{{ f.name }}</bdi><span>{{ f.bytes }} B</span><UIcon name="i-lucide-download"/></a>
        <h3 v-if="release.history?.length">{{ tr('نسخه‌های آزمایشی پیشین','Earlier previews') }}</h3>
        <details v-for="old in release.history" :key="old.version" class="archive">
          <summary><bdi>{{ old.version }}</bdi></summary>
          <div class="stack">
            <a :href="revision+old.commit" dir="ltr" class="textLink filename">{{ old.commit }}</a>
            <a v-for="f in old.files" :key="f.name" class="file" :href="f.url" download dir="ltr" @click.exact.prevent="transfer.open(f)">
              <bdi>{{ f.name }}</bdi><span>{{ f.bytes }} B</span><UIcon name="i-lucide-download"/>
            </a>
            <a :href="'/downloads/'+old.version+'/manifest.json'" dir="ltr" class="textLink">SHA-256 · JSON</a>
          </div>
        </details>
        <TransferDialog ref="transfer" :fa="fa"/>
      </template>
      <p v-else role="alert">{{ tr('فهرست تأییدشده در دسترس نیست.','Verified catalog unavailable.') }}</p>
      <div class="utility"><NuxtLink :to="to('download')">{{ labels.download }}</NuxtLink><a href="/downloads/manifest.json">JSON</a>
        <a href="https://github.com/DigitalogicIR/digitalogic-connect/commits/connect/stable/">{{ tr('تاریخچهٔ تغییرات','Change history') }}</a>
      </div>
    </div>
    <div v-else class="slab lesson">
      <div class="stack">
        <h2>{{ section==='enterprise' ? tr('شبکهٔ تیم شما','Your team network') : tr('زمینهٔ همکاری','Work with us') }}</h2>
        <p>{{ section==='enterprise' ? tr('برای راه‌اندازی، نوع استفاده و تعداد دستگاه‌های تیم را مشخص کنید.','Plan your rollout by use case and fleet size.') : tr('درخواست را آماده کنید و از راه‌های تماس دیجیتالاجیک بفرستید.','Prepare a short brief for Digitalogic’s team.') }}</p>
        <NuxtLink v-for="key in ['network','guide','download']" :key="key" class="file" :to="to(key)">{{ labels[key] }}<UIcon class="arrow" name="i-lucide-arrow-up-right"/></NuxtLink>
      </div>
      <form class="stack mini" @submit.prevent="copy(draft)" @input="copied=''">
        <label>{{ tr('نوع درخواست','Request') }}<select v-model="role"><option v-for="r in roles" :key="r">{{ r }}</option></select></label>
        <label>{{ tr('تعداد دستگاه‌ها','Devices') }}<select v-model="count"><option v-for="amount in ['۱–۱۰','۱۱–۵۰','۵۱–۲۰۰','۲۰۰+']" :key="amount" :value="amount">{{ fa ? amount : amount.replace(/[۰-۹]/g,c=>'۰۱۲۳۴۵۶۷۸۹'.indexOf(c)) }}</option></select></label>
        <label>{{ tr('توضیح کوتاه','Short brief') }}<textarea v-model="note" rows="3" maxlength="700"/></label>
        <div class="actions"><button class="action"><UIcon name="i-lucide-copy"/>{{ tr('کپی درخواست','Copy brief') }}</button>
          <a class="textLink" href="https://digitalogic.ir/our-contacts/">{{ tr('تماس با دیجیتالاجیک','Contact Digitalogic') }}</a>
        </div>
      </form>
    </div>
    <p class="preserve" role="status">{{ copied }}</p>
  </section>
</template>
