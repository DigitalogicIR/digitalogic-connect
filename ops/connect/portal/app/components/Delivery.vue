<script setup>
import { catalog, packagesFor } from '../../../web/catalog.mjs'
import { deviceFirst } from '../../shared/device.mjs'
import { routeTo } from '../../shared/routes.mjs'
const props = defineProps(['fa','release','device','best','lang','full'])
const emit = defineEmits(['open','retry','chooseRole'])
const { tr, size, platforms, archNames } = catalog(props.fa)
const os = ref('')
const buckets = computed(() => Object.keys(platforms).map(key => ({
  key, name:platforms[key][0], files:packagesFor(props.release?.files || [],key,props.best)
})).filter(group => group.files.length))
const ordered = computed(() => deviceFirst(buckets.value,props.device))
const forPhone = computed(() => routeTo(props.lang,'download') + '?os=android#download')
const phone = ref(), copied = ref('')
const note = computed(() => {
  const d = props.device
  if (!d?.os) return ''
  if (d.os === 'windows' && d.role === 'server') return tr('نسخهٔ چندکاربره منتشر نشده است.','No multi-user edition is available.')
  if (!buckets.value.some(row => row.key === d.os) || (d.arch && !props.best))
    return tr('برای این دستگاه نسخه‌ای منتشر نشده است.','No release for this device.')
  if (!d.arch) return tr('معماری پردازنده را انتخاب کنید.','Select your processor.')
  return ''
})
const instructions = {
  windows:tr('در تنظیمات ویندوز، «سیستم ← درباره ← نوع سیستم» را ببینید. فایل ZIP را استخراج کنید و برنامه را از همان پوشه اجرا کنید.','Check System → About → System type. Extract the ZIP and run the app from that folder.'),
  android:tr('برای پردازندهٔ ۶۴ بیتی ARM، نسخهٔ ARM64 و برای ۳۲ بیتی ARM، نسخهٔ ARMv7 را بگیرید. فایل APK را روی گوشی باز کنید.','Choose ARM64 for 64-bit ARM or ARMv7 for 32-bit ARM. Open the APK on the phone.'),
  linux:tr('در ترمینال uname -m را اجرا کنید. برای x86_64 نسخهٔ x64 و برای aarch64 نسخهٔ ARM64 را دانلود و استخراج کنید.','Run uname -m. Choose x64 for x86_64 or ARM64 for aarch64, then unpack the archive.')
}
function choose(e,file) {
  if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey || e.button !== 0) return
  e.preventDefault()
  emit('open',file)
}
async function copyPhone() {
  const target = location.origin + forPhone.value
  try { await navigator.clipboard.writeText(target); copied.value = tr('کپی شد','Copied') }
  catch { copied.value = target }
}
onMounted(() => {
  const initial = new URLSearchParams(location.search).get('os')
  if (buckets.value.some(group => group.key === initial)) os.value = initial
})
</script>
<template>
  <section id="download" class="blocky">
    <div class="line heading">
      <div>
        <span class="over"><UIcon name="i-lucide-package-open"/> {{ release?.channel === 'preview' ? tr('نسخهٔ آزمایشی','Preview') : tr('انتشار','Release') }} <bdi dir="ltr">{{ release?.version }}</bdi></span>
        <component :is="full ? 'h1' : 'h2'">{{ tr('دانلود دیجی کانکت','Download Digi Connect') }}</component>
      </div>
      <button class="outlineBtn" @click="phone.showModal()"><UIcon name="i-lucide-qr-code"/>{{ tr('دریافت روی گوشی','Send to phone') }}</button>
    </div>
    <div v-if="!release" role="alert" class="slab line">{{ tr('فهرست تأییدشده در دسترس نیست.','Verified catalog unavailable.') }}
      <button class="action" @click="emit('retry')">{{ tr('تلاش دوباره','Retry') }}</button>
    </div>
    <template v-else>
      <div id="packages" class="picker">
        <div class="segments" role="group" :aria-label="tr('سیستم‌عامل','Operating system')">
          <button v-for="group in [{key:'',name:tr('همه','All')},...buckets]" :key="group.key" :aria-pressed="os === group.key" @click="os=group.key">{{ group.name }}</button>
        </div>
        <div v-if="device?.name && (!os || os === device.os)" class="env">
          <UIcon name="i-lucide-scan-line"/><bdi>{{ device.name }} {{ archNames[device.arch] || device.arch }}</bdi>
          <button v-if="device.os === 'windows'" class="textLink" @click="emit('chooseRole',device.role === 'server' ? 'client' : 'server')">
            {{ device.role === 'server' ? tr('رایانهٔ شخصی','Use desktop') : tr('ویندوز سرور؟','Windows Server?') }}
          </button>
          <span v-if="note" role="status">{{ note }}</span>
        </div>
      </div>
      <div class="packages" :class="{ single:os }">
        <article v-for="group in ordered" v-show="!os || os === group.key" :key="group.key" class="slab package" :class="{ recommended:best?.platform === group.key }">
          <div class="stack">
            <div class="line">
              <div class="withIcon">
                <span class="appicon" :class="group.key"><svg viewBox="0 0 24 24" aria-hidden="true"><path :d="platforms[group.key][2]"/></svg></span>
                <div><h3>{{ group.name }}</h3><small>{{ platforms[group.key][1] }} · <bdi>{{ group.files[0].ext.toUpperCase() }}</bdi></small></div>
              </div>
              <span v-if="best?.platform === group.key" class="pill">{{ tr('پیشنهادی','Recommended') }}</span>
            </div>
            <div class="options">
              <a v-for="file in group.files" :key="file.name" :href="file.url" :title="file.name" :class="{selected:best?.name === file.name}" class="file" download @click="choose($event,file)">
                <bdi>{{ archNames[file.arch] }}</bdi><span>{{ size(file.bytes) }}</span><UIcon name="i-lucide-download"/>
              </a>
            </div>
          </div>
          <div class="details">
            <p v-if="full || os">{{ instructions[group.key] }}</p>
            <small v-if="group.key === 'windows' && release.channel === 'preview'">{{ tr('این نسخه امضای دیجیتال ندارد.','This preview is unsigned.') }}</small>
            <details>
              <summary>{{ tr('مشخصات فایل‌ها','File details') }} · <bdi>SHA-256</bdi></summary>
              <div v-for="file in group.files" :key="file.name" class="digest" dir="ltr">
                <a :href="file.url" download>{{ file.name }}</a><code>{{ file.sha256 }}</code>
              </div>
            </details>
          </div>
        </article>
      </div>
      <div class="utility">
        <NuxtLink v-if="!full" :to="routeTo(lang,'download')"><UIcon name="i-lucide-list-filter"/>{{ tr('راهنمای انتخاب نسخه','Version guide') }}</NuxtLink>
        <NuxtLink :to="routeTo(lang,'releases')"><UIcon name="i-lucide-history"/>{{ tr('جزئیات انتشار','Release details') }}</NuxtLink>
        <a href="/downloads/manifest.json"><UIcon name="i-lucide-braces"/>{{ tr('فهرست فایل‌ها','Manifest') }}</a>
        <a href="#cli"><UIcon name="i-lucide-terminal"/>{{ tr('خط فرمان','Command line') }}</a>
      </div>
    </template>
    <dialog ref="phone" aria-labelledby="phone-title" @click.self="phone.close()">
      <article class="modal-body stack">
        <div class="line"><h2 id="phone-title">{{ tr('دانلود روی گوشی','Download on your phone') }}</h2>
          <button class="tool" :aria-label="tr('بستن','Close')" @click="phone.close()"><UIcon name="i-lucide-x"/></button>
        </div>
        <img :src="'/api/phone?lang='+lang" alt="QR" width="216" height="216" class="qr">
        <a class="action" :href="forPhone">Android · APK</a>
        <button class="outlineBtn" @click="copyPhone">{{ copied || tr('کپی پیوند','Copy link') }}</button>
      </article>
    </dialog>
  </section>
</template>
