<script setup>
import { receive } from '../../../web/transfer.mjs'
import { compareFile } from '../../../web/check.mjs'
import { catalog } from '../../../web/catalog.mjs'
const props = defineProps(['fa'])
const { tr, number, size, platforms, archNames } = catalog(props.fa)
const modal = ref(), item = ref(), phase = ref(''), got = ref(0), url = ref(''), picked = ref(''), shareFile = shallowRef()
let sequence = 0, comparison = 0, controller, timer
const busy = computed(() => ['stream','check'].includes(phase.value))
const available = ref(false)
onMounted(() => { available.value = !!(crypto.subtle && window.ReadableStream && URL.createObjectURL) })
function reset() {
  sequence++
  comparison++
  clearTimeout(timer)
  controller?.abort()
  controller = null
  if (url.value) URL.revokeObjectURL(url.value)
  url.value = picked.value = phase.value = ''
  shareFile.value = null
  got.value = 0
}
async function open(file) {
  reset()
  item.value = file
  await nextTick()
  if (!modal.value.showModal) { location.assign(file.url); return }
  modal.value.showModal()
}
defineExpose({ open })
onBeforeUnmount(reset)
async function start() {
  if (busy.value || url.value) return
  const file = item.value, id = ++sequence
  got.value = 0
  phase.value = 'stream'
  const request = controller = new AbortController()
  let stalled = false
  function report(n) {
    if (id !== sequence) return
    got.value = n
    clearTimeout(timer)
    timer = setTimeout(() => { stalled = true; request.abort() }, 30000)
  }
  report(0)
  try {
    const blob = await receive(file, request.signal, report, () => {
      if (id === sequence) { phase.value = 'check'; clearTimeout(timer) }
    })
    if (id !== sequence) return
    if (request.signal.aborted) throw request.signal.reason
    url.value = URL.createObjectURL(blob)
    phase.value = 'ready'
    try {
      const payload = { files:[new File([blob], file.name, {type:blob.type})] }
      if (navigator.share && navigator.canShare?.(payload)) shareFile.value = payload
    } catch {}
  } catch (e) {
    if (id !== sequence) return
    phase.value = stalled ? 'timeout' : request.signal.aborted ? 'cancel' :
      /Mismatch|Overflow|Unexpected|Incomplete/.test(e.message) ? 'invalid' : 'error'
  } finally { if (id === sequence) clearTimeout(timer) }
}
async function share() {
  const id = sequence
  try { await navigator.share(shareFile.value) } catch (e) {
    if (id === sequence && e.name !== 'AbortError') picked.value = tr('اشتراک انجام نشد. فایل را ذخیره کنید.','Sharing failed. Save the file instead.')
  }
}
async function compare(event) {
  const file = event.target.files[0], id = ++comparison
  if (!file) return
  event.target.value = ''
  picked.value = messages.check
  try {
    const ok = await compareFile(file,item.value.bytes,item.value.sha256)
    if (id === comparison) picked.value = ok ? messages.ready : messages.invalid
  } catch { if (id === comparison) picked.value = messages.error }
}
async function copy() {
  const id = ++comparison
  try {
    await navigator.clipboard.writeText(item.value.sha256)
    if (comparison === id) picked.value = tr('کپی شد','Copied')
  } catch { if (id === comparison) window.getSelection()?.selectAllChildren(modal.value.querySelector('code')) }
}
const messages = {
  stream:tr('در حال دانلود','Downloading'), check:tr('بررسی فایل…','Checking file…'),
  ready:tr('فایل با نسخهٔ منتشرشده یکسان است.','File matches this release.'),
  timeout:tr('پاسخی دریافت نشد. دوباره تلاش کنید.','Download stalled. Try again.'),
  cancel:tr('دانلود لغو شد.','Download cancelled.'),
  error:tr('بررسی کامل نشد. دوباره تلاش کنید.','Verification failed. Try again.'),
  invalid:tr('اندازه یا هش فایل مطابقت ندارد. از این فایل استفاده نکنید.','Incorrect size or checksum. Do not use this file.')
}
</script>
<template>
  <dialog ref="modal" aria-labelledby="dialog-title" @close="reset" @click.self="modal.close()">
    <article v-if="item" class="modal-body stack">
      <div class="line"><h2 id="dialog-title">{{ platforms[item.platform][0] }} · <bdi>{{ archNames[item.arch] }}</bdi></h2>
        <button class="tool" :aria-label="tr('بستن','Close')" @click="modal.close()"><UIcon name="i-lucide-x"/></button>
      </div>
      <bdi class="over" dir="ltr">{{ item.url.split('/')[2] }}</bdi><bdi class="filename" dir="ltr">{{ item.name }}</bdi>
      <p>{{ platforms[item.platform][3] }}</p>
      <div v-if="phase" role="status" class="mini stack">
        <div class="line"><strong>{{ messages[phase] }}</strong><bdi>{{ number.format(Math.floor(got * 100 / item.bytes)) }}{{ fa ? '٪' : '%' }}</bdi></div>
        <progress :max="item.bytes" :value="got" />
        <small>{{ size(got) }} {{ tr('از','of') }} {{ size(item.bytes) }}</small>
      </div>
      <div class="actions">
        <button v-if="busy" class="outlineBtn" @click="controller.abort()">{{ tr('لغو','Cancel') }}</button>
        <template v-else-if="url">
          <a class="action" :href="url" :download="item.name"><UIcon name="i-lucide-save"/>{{ tr('ذخیرهٔ فایل','Save file') }}</a>
          <button v-if="shareFile" class="outlineBtn" @click="share">{{ tr('اشتراک فایل','Share file') }}</button>
        </template>
        <template v-else>
          <button v-if="available" class="action" @click="start"><UIcon name="i-lucide-shield-check"/>{{ phase ? tr('تلاش دوباره','Retry') : tr('دانلود و بررسی','Download & verify') }} · {{ size(item.bytes) }}</button>
          <a v-if="phase !== 'invalid'" :href="item.url" download class="outlineBtn">{{ tr('دانلود مستقیم','Direct download') }}</a>
        </template>
      </div>
      <details class="check">
        <summary>{{ tr('بررسی فایل روی دستگاه','Check a local file') }} · <bdi>SHA-256</bdi></summary>
        <code dir="ltr">{{ item.sha256 }}</code>
        <div class="actions"><button class="outlineBtn" @click="copy">{{ tr('کپی هش','Copy hash') }}</button>
          <label class="outlineBtn upload">{{ tr('انتخاب فایل','Choose file') }}<input type="file" @change="compare"></label>
        </div>
        <p role="status">{{ picked }}</p>
      </details>
    </article>
  </dialog>
</template>
