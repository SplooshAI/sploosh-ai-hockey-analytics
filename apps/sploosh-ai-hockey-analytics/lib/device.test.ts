import { describe, expect, it } from 'vitest'
import { deviceDetails, deviceKind, loadDeviceHints, userAgentVersions } from './device'

const mac = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Safari/605.1.15'

describe('device kind', () => {
  it.each([
    [mac, 0, 'Desktop', 'Mac OS X', 'Safari'],
    [mac, 5, 'Tablet', 'iPadOS', 'Safari'],
    ['Mozilla/5.0 (iPhone; CPU iPhone OS 26_0 like Mac OS X) AppleWebKit/605.1.15 Version/26.0 Mobile/15E148 Safari/604.1', 5, 'Mobile', 'iOS', 'Safari'],
    ['Mozilla/5.0 (Linux; Android 16; K) AppleWebKit/537.36 Chrome/140.0 Mobile Safari/537.36', 5, 'Mobile', 'Android', 'Chrome'],
    ['Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/140.0 Safari/537.36 Edg/140.0', 0, 'Desktop', 'Windows', 'Microsoft Edge'],
    ['Mozilla/5.0 (iPhone; CPU iPhone OS 26_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148 [FBAN/FBIOS;FBAV/500]', 5, 'Mobile', 'iOS', 'Facebook or Instagram'],
    ['', 0, 'Desktop', 'Other', 'Other'],
  ])('reads %s', (agent, touch, type, os, browser) => {
    expect(deviceKind(agent, touch)).toEqual({ $device_type: type, $os: os, $browser: browser })
  })
})

describe('device versions and model', () => {
  it('reads versions a user agent reports truthfully and skips frozen ones', () => {
    expect(userAgentVersions('Mozilla/5.0 (iPhone; CPU iPhone OS 18_6 like Mac OS X) Version/26.0 Mobile Safari/604.1')).toEqual({ $browser_version: 26, $os_version: '18.6' })
    expect(userAgentVersions(mac)).toEqual({ $browser_version: 26 })
  })

  it('adds the model and system version where the browser offers them', async () => {
    await loadDeviceHints({ getHighEntropyValues: async () => ({ model: 'Pixel 10', platform: 'Android', platformVersion: '16.0.0', fullVersionList: [{ brand: 'Google Chrome', version: '140.0.7339.80' }] }) })
    expect(deviceDetails(mac)).toEqual({ $browser_version: 140, $os_version: '16.0.0', device_model: 'Pixel 10' })
  })
})
