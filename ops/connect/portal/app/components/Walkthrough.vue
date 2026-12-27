<script setup>
import { routeTo } from '../../shared/routes.mjs'
const props = defineProps(['fa','lang','full'])
const tr = (f,e) => props.fa ? f : e
const mode = ref('id'), step = ref(0), autoplay = ref(false)
const modes = [{key:'id',name:tr('با شناسه','Device ID')},{key:'lan',name:tr('در شبکهٔ محلی','Local network')}]
const steps = computed(() => [
  [tr('برنامه را باز کنید','Open the app'),tr('روی هر دو دستگاه نسخهٔ مناسب را اجرا کنید.','Run the matching build on each device.')],
  mode.value === 'id' ? [tr('شناسه را وارد کنید','Enter the ID'),tr('شناسهٔ دستگاه مقصد را در کادر اتصال بنویسید.','Type the other device’s ID into the connection field.')]
    : [tr('نشانی را وارد کنید','Enter the address'),tr('دسترسی مستقیم را روی مقصد فعال کنید. نشانی محلی و درگاه را بنویسید.','Enable direct access on the destination. Enter its LAN address and port.')],
  [tr('متصل شوید','Connect'),tr('«اتصال» را بزنید و نتیجه را روی دستگاه مقصد ببینید.','Select Connect and check the incoming request on the other device.')]
])
let timer
function toggle() {
  autoplay.value = !autoplay.value
  clearInterval(timer)
  if (autoplay.value) {
    step.value = 0
    timer = setInterval(() => { if (step.value === 2) toggle(); else step.value++ }, 3200)
  }
}
function select(index) { if (autoplay.value) toggle(); step.value = index }
onBeforeUnmount(() => clearInterval(timer))
</script>
<template>
  <section id="guide" class="blocky">
    <div class="line heading">
      <component :is="full ? 'h1' : 'h2'">{{ tr('اولین اتصال در سه گام','Your first connection') }}</component>
      <div class="segments" role="group" :aria-label="tr('روش اتصال','Connection method')">
        <button v-for="tab in modes" :key="tab.key" :aria-pressed="mode === tab.key" @click="mode=tab.key; select(0)">{{ tab.name }}</button>
      </div>
    </div>
    <div class="slab lesson">
      <div class="steps">
        <button v-for="(row,i) in steps" :key="i" :aria-pressed="step === i" @click="select(i)">
          <strong>{{ fa ? '۱۲۳'[i] : i+1 }}</strong><span><b>{{ row[0] }}</b><small>{{ row[1] }}</small></span>
        </button>
        <p v-if="mode === 'lan'">{{ tr('این مسیر ممکن است رمزنگاری نشده باشد. فقط در شبکهٔ محلی مطمئن استفاده کنید.','This route may be unencrypted. Use only on a trusted LAN.') }}</p>
      </div>
      <div class="stage">
        <div class="stageTop"><b>{{ tr('نمایش مراحل','Walkthrough') }}</b>
          <button class="tool" :aria-label="autoplay ? tr('مکث','Pause') : tr('پخش','Play')" @click="toggle"><UIcon v-if="autoplay" name="i-lucide-pause"/><UIcon v-else name="i-lucide-play"/></button>
        </div>
        <div :key="step+mode" class="window">
          <div class="bar"><i/><i/><i/><bdi>Digi Connect</bdi></div>
          <div v-if="step===0" class="pair"><UIcon name="i-lucide-monitor"/><UIcon name="i-lucide-ellipsis"/><UIcon name="i-lucide-smartphone"/></div>
          <div v-else-if="step===1" class="inputDemo" dir="ltr"><bdi>{{ mode === 'id' ? '123 456 789' : '192.168.1.25:21118' }}</bdi><UIcon name="i-lucide-arrow-right"/></div>
          <div v-else class="paired"><UIcon name="i-lucide-screen-share"/><b>{{ tr('درخواست اتصال','Connection request') }}</b></div>
          <UIcon class="cursor" name="i-lucide-mouse-pointer-2"/>
        </div>
        <div class="dots"><i v-for="n in 3" :key="n" :class="{on:step===n-1}"/></div>
      </div>
    </div>
    <div class="utility"><NuxtLink :to="routeTo(lang,'network')"><UIcon name="i-lucide-network"/>{{ tr('تنظیمات شبکه','Network settings') }}</NuxtLink>
      <NuxtLink :to="routeTo(lang,'help')"><UIcon name="i-lucide-life-buoy"/>{{ tr('عیب‌یابی اتصال','Troubleshoot') }}</NuxtLink></div>
  </section>
</template>
