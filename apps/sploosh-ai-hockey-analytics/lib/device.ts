/** Broad categories for analytics, never the user agent itself or a model or version number */
export function deviceKind(userAgent: string, touchPoints = 0) {
  // An iPad asks for desktop pages by calling itself a Mac, but a Mac has no touch screen
  const iPad = /iPad/.test(userAgent) || (/Macintosh/.test(userAgent) && touchPoints > 1)
  const os = iPad ? 'iPadOS'
    : /iPhone|iPod/.test(userAgent) ? 'iOS'
    : /Android/.test(userAgent) ? 'Android'
    : /Windows/.test(userAgent) ? 'Windows'
    : /Macintosh/.test(userAgent) ? 'Mac OS X'
    : /CrOS/.test(userAgent) ? 'Chrome OS'
    : /Linux/.test(userAgent) ? 'Linux'
    : 'Other'
  const type = iPad || (os === 'Android' && !/Mobile/.test(userAgent)) ? 'Tablet'
    : /Mobi|iPhone|iPod/.test(userAgent) ? 'Mobile'
    : 'Desktop'
  // Order matters: most browsers also claim to be Chrome or Safari
  const browser = /FBAN|FBAV|Instagram/.test(userAgent) ? 'Facebook or Instagram'
    : /Edg(e|A|iOS)?\//.test(userAgent) ? 'Microsoft Edge'
    : /Firefox|FxiOS/.test(userAgent) ? 'Firefox'
    : /SamsungBrowser/.test(userAgent) ? 'Samsung Internet'
    : /Chrome|CriOS/.test(userAgent) ? 'Chrome'
    : /Safari/.test(userAgent) ? 'Safari'
    : 'Other'
  return { $device_type: type, $os: os, $browser: browser }
}

interface Hints {
  getHighEntropyValues: (names: string[]) => Promise<{
    model?: string
    platform?: string
    platformVersion?: string
    fullVersionList?: { brand: string; version: string }[]
  }>
}

export type DeviceDetails = Partial<{ $browser_version: number; $os_version: string; device_model: string }>

/** Only what the browser reports truthfully. Frozen user agent values are left out rather than guessed */
export function userAgentVersions(userAgent: string): DeviceDetails {
  const browser = userAgent.match(/(?:Edg(?:e|A|iOS)?|FxiOS|Firefox|SamsungBrowser|CriOS|Chrome|Version)\/(\d+(?:\.\d+)?)/)?.[1]
  // Macs, Windows, and reduced Android all repeat one old number, so only iPhones and iPads count here
  const os = userAgent.match(/(?:iPhone OS|CPU OS) (\d+(?:_\d+)?)/)?.[1]?.replace('_', '.')
  return { ...(browser ? { $browser_version: Number(browser) } : {}), ...(os ? { $os_version: os } : {}) }
}

let hinted: DeviceDetails = {}

/** Chromium browsers can also say the Android model and the real system version */
export async function loadDeviceHints(data = (navigator as Navigator & { userAgentData?: Hints }).userAgentData) {
  try {
    const values = await data?.getHighEntropyValues(['model', 'platformVersion', 'fullVersionList'])
    if (!values) return
    const brand = values.fullVersionList?.find((b) => /Chrome|Edge|Opera|Samsung/.test(b.brand))
    // Windows reports its own numbering here, which does not match the product name
    const os = values.platform === 'Windows' ? undefined : values.platformVersion
    hinted = {
      ...(brand ? { $browser_version: parseFloat(brand.version) } : {}),
      ...(os ? { $os_version: os } : {}),
      ...(values.model ? { device_model: values.model } : {}),
    }
  } catch {
    // The browser may refuse; the user agent values still apply
  }
}

export const deviceDetails = (userAgent: string): DeviceDetails => ({ ...userAgentVersions(userAgent), ...hinted })
