import QRCode from 'qrcode'
import { origin, routeTo } from '../../shared/routes.mjs'

export default defineEventHandler(async event => {
  const locale = getQuery(event).lang === 'en' ? 'en' : 'fa'
  setHeader(event,'Content-Type','image/svg+xml')
  setHeader(event,'Cache-Control','public, max-age=3600')
  return QRCode.toString(origin + routeTo(locale,'download') + '?os=android#download',
    { type:'svg', margin:4, errorCorrectionLevel:'M', color:{dark:'#111c46'} })
})
