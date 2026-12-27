export const origin = 'https://connect.digitalogic.ir'
export const sections = ['', 'download', 'guide', 'network', 'enterprise', 'cooperation', 'releases', 'help', 'features']
export function routeTo(lang, key = '') {
  return ((lang === 'fa' ? '' : '/en') + (key ? '/' + key : '')) || '/'
}
