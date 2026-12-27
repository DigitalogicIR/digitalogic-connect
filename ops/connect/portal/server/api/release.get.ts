import { readFile } from 'node:fs/promises'
import { readManifest } from '../../../web/transfer.mjs'

export default defineEventHandler(async event => {
  setHeader(event, 'Cache-Control', 'no-store')
  try {
    const data = JSON.parse(await readFile(useRuntimeConfig(event).catalog, 'utf8'))
    const files = readManifest(data)
    if (!/^[0-9a-f]{40}$/.test(data.commit) || !['preview','stable'].includes(data.channel)
      || files.length !== data.files.length) throw Error()
    const history = (data.history || []).map((old: typeof data) => {
      const packages = readManifest(old)
      if (old.channel !== 'preview' || !/^[0-9a-f]{40}$/.test(old.commit) ||
          old.version === data.version || old.files.length !== packages.length) throw Error()
      return { version:old.version, channel:old.channel, commit:old.commit, files:packages }
    })
    return { version:data.version, channel:data.channel, commit:data.commit, files, history }
  } catch {
    throw createError({statusCode:503,statusMessage:'Verified catalog unavailable'})
  }
})
