<script setup>
import { routeTo } from '../../shared/routes.mjs'
import lightAsset from '../../../web/wordmark.svg?url'
import darkAsset from '../../../web/wordmark-dark.svg?url'
const logo = new URL(lightAsset,'https://connect.digitalogic.ir').pathname
const inverse = new URL(darkAsset,'https://connect.digitalogic.ir').pathname
const props = defineProps(['fa','lang','section','labels'])
const tr = (f,e) => props.fa ? f : e
const to = key => routeTo(props.lang,key)
const menu = ref(false), dropdown = ref(), compact = ref(), dropdownPanel = ref()
const system = ref(''), dismissed = ref(false)
const modes = ['', 'light', 'dark']
const modeNames = [tr('سیستم','System'),tr('روشن','Light'),tr('تیره','Dark')]
let media, instance, active = true
function apply() {
  document.documentElement.classList.toggle('dark',system.value === 'dark' || (!system.value && media.matches))
}
function change() {
  system.value = modes[(modes.indexOf(system.value)+1)%3]
  try { localStorage.setItem('connect-theme',system.value) } catch {}
  apply()
}
function dismiss() {
  dismissed.value = true
  try { sessionStorage.setItem('connect.strip','hide') } catch {}
}
onMounted(async () => {
  media = window.matchMedia('(prefers-color-scheme: dark)')
  try {
    const saved = localStorage.getItem('connect-theme')
    if (modes.includes(saved)) system.value = saved
    dismissed.value = sessionStorage.getItem('connect.strip') === 'hide'
  } catch {}
  apply()
  media.addEventListener('change',apply)
  const bs = await import('bootstrap/dist/js/bootstrap.min.js')
  if (active) instance = (bs.default || bs).Dropdown.getOrCreateInstance(dropdown.value,{ display:'static' })
})
onBeforeUnmount(() => {
  active = false
  media?.removeEventListener('change',apply)
  instance?.dispose()
})
</script>
<template>
  <div v-if="!dismissed && !section" class="strip">
    <NuxtLink :to="to('enterprise')"><UIcon name="i-lucide-building-2"/>{{ tr('دیجی کانکت برای تیم‌ها','Digi Connect for teams') }}<span>{{ tr('راه‌اندازی شبکه','Network setup') }} <UIcon class="arrow" name="i-lucide-arrow-up-right"/></span></NuxtLink>
    <button :aria-label="tr('بستن','Dismiss')" @click="dismiss"><UIcon name="i-lucide-x"/></button>
  </div>
  <header @keydown.esc="menu=false;compact?.focus()">
    <div class="wrap line nav">
      <NuxtLink class="brand" :to="to('')"><img :src="logo" class="for-light" alt="دیجیتالاجیک"><img class="for-dark" :src="inverse" alt="Digitalogic"></NuxtLink>
      <nav class="desktopNav">
        <NuxtLink v-for="key in ['features','download','guide']" :key="key" :to="to(key)">{{ labels[key] }}</NuxtLink>
        <div class="dropdown">
          <button ref="dropdown" aria-expanded="false" data-bs-toggle="dropdown">{{ tr('منابع','Resources') }} <UIcon name="i-lucide-chevron-down"/></button>
          <div ref="dropdownPanel" class="dropdown-menu slab">
            <NuxtLink v-for="key in ['network','releases','help','cooperation']" :key="key" class="dropdown-item" :to="to(key)">{{ labels[key] }}</NuxtLink>
          </div>
        </div>
        <NuxtLink :to="to('enterprise')">{{ labels.enterprise }}</NuxtLink>
      </nav>
      <div class="actions">
        <NuxtLink class="lang tool" :to="routeTo(fa?'en':'fa',section)" :lang="fa?'en':'fa'" :aria-label="fa?'English':'فارسی'">{{ fa ? 'EN' : 'فا' }}</NuxtLink>
        <button class="tool" :title="modeNames[modes.indexOf(system)]" :aria-label="tr('تغییر پوسته','Change theme') + ' · ' + modeNames[modes.indexOf(system)]" @click="change">
          <UIcon v-if="!system" name="i-lucide-monitor"/><UIcon v-else-if="system === 'light'" name="i-lucide-sun"/><UIcon v-else name="i-lucide-moon"/>
        </button>
        <NuxtLink class="navCta" :to="to('download')"><UIcon name="i-lucide-download"/>{{ tr('دانلود','Download') }}</NuxtLink>
        <button ref="compact" class="tool burger" aria-controls="mobile-menu" :aria-label="tr('فهرست','Menu')" :aria-expanded="menu" @click="menu=!menu"><UIcon v-if="menu" name="i-lucide-x"/><UIcon v-else name="i-lucide-menu"/></button>
      </div>
    </div>
    <nav v-if="menu" id="mobile-menu" class="wrap">
      <NuxtLink v-for="(label,key) in labels" :key="key" :to="to(key)" @click="menu=false">{{ label }}</NuxtLink>
    </nav>
  </header>
</template>
