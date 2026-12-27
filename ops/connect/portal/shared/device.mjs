// DorsanDesk download selector, adapted to canonical RustDesk package identities.
// Never turn arm (without a bitness) or Win32 into a specific architecture.
export function archFromSignals(ua, platform, high = {}) {
  const a = String(high.architecture || '').toLowerCase()
  const bit = String(high.bitness || '')
  const signals = ua + ' ' + platform
  if (/arm|aarch/.test(a) || /aarch64|arm64|armv7/i.test(signals)) {
    if (bit === '32' || /armv7/i.test(signals)) return 'armv7'
    if (bit === '64' || /aarch64|arm64/i.test(a + ' ' + signals)) return 'aarch64'
    return ''
  }
  if (high.wow64 === true || /WOW64/i.test(ua)) return 'x86_64'
  if (/x86|amd64|x64/.test(a)) {
    if (bit === '64' || /amd64|x64/.test(a)) return 'x86_64'
    if (bit === '32') return 'x86'
  }
  if (/Win64|x64|amd64|x86_64/i.test(signals)) return 'x86_64'
  return ''
}

export function windowsVersion(ua, high, role) {
  const nt = ua.match(/Windows NT ([\d.]+)/i)
  if (role === 'server') return 'Windows Server'
  const major = parseInt(String(high.platformVersion || '').split('.')[0], 10)
  if (major >= 13) return 'Windows 11+'
  if (major > 0) return 'Windows 10'
  const old = { '6.3':'Windows 8.1','6.2':'Windows 8','6.1':'Windows 7','6.0':'Windows Vista','5.1':'Windows XP' }
  return nt && old[nt[1]] || (nt ? 'Windows NT ' + nt[1] : 'Windows')
}

export function detect(nav, high = {}, choice = 'auto') {
  const ua = nav.userAgent || '', platform = nav.platform || ''
  const role = choice === 'auto' ? (/\bWindows[\s_-]*Server\b/i.test(ua) ? 'server' : 'client') : choice
  const os = /iPad|iPhone|iPod/i.test(ua) || (platform === 'MacIntel' && nav.maxTouchPoints > 1) ? 'ios'
    : /Android/i.test(ua) ? 'android' : /Windows/i.test(ua) || nav.userAgentData?.platform === 'Windows' ? 'windows'
    : /CrOS/i.test(ua) ? 'chromeos' : /Macintosh/i.test(ua) ? 'macos' : /Linux/i.test(ua) ? 'linux' : ''
  const android = /Android\s([\d.]+)/i.exec(ua)
  const name = os === 'windows' ? windowsVersion(ua, high, role) :
    os === 'android' && android && !/Android 10; K(?:[;)])/i.test(ua) ? 'Android ' + android[1] :
    ({android:'Android',linux:'Linux',ios:'iOS / iPadOS',macos:'macOS',chromeos:'ChromeOS'})[os]
  return { os, name, role, arch: archFromSignals(ua, platform, high) }
}

export function recommended(files, device) {
  if (device.os === 'windows' && device.role === 'server') return
  return files.find(file => file.platform === device.os && file.arch === device.arch)
}

export function watchDevice(update) {
  let high = {}, choice = 'auto', active = true
  const key = 'connect.download.windows.v1'
  try {
    const saved = sessionStorage.getItem(key)
    if (['client','server'].includes(saved)) choice = saved
  } catch {}
  const render = () => { if (active) update(detect(navigator, high, choice)) }
  render()
  try {
    navigator.userAgentData?.getHighEntropyValues?.(['architecture','bitness','platformVersion','wow64'])
      .then(values => { high = values || {}; render() }).catch(() => {})
  } catch {}
  return {
    select(role) {
      choice = role
      try { sessionStorage.setItem(key, choice) } catch {}
      render()
    },
    stop() { active = false }
  }
}

// Keep the selector in a fixed order. Lift a supported OS above the fold
// without picking a processor or hiding the rest of the catalog.
export function deviceFirst(groups, device) {
  const match = groups.find(group => group.key === device?.os)
  if (!match || match === groups[0]) return groups
  return [match, ...groups.filter(group => group !== match)]
}
