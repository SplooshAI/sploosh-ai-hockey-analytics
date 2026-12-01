import { afterEach, describe, expect, it, vi } from 'vitest'
import { buildShotChartSvg, downloadShotChart, exportFileName, exportLogoUrl } from './shot-chart-export'

function svg(inner: string) {
  const host = document.createElement('div')
  host.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" class="w-full" viewBox="-75 -75 2550 1170">${inner}</svg>`
  return host.querySelector('svg') as SVGSVGElement
}

describe('shot chart export', () => {
  const result = buildShotChartSvg(
    svg('<path id="rink"/>'),
    svg('<rect data-export="skip"/><circle id="hit" data-export="skip"><title>Event ID: 1</title></circle><circle id="shot"/>'),
    {
      away: { abbrev: 'SEA', color: '#001628', score: 4, note: '31 SOG', logo: 'https://assets.nhle.com/logos/nhl/svg/SEA_light.svg' },
      home: { abbrev: 'EDM', color: '#FF4C00', score: 2, note: '27 SOG' },
      period: 'Final',
    },
  )

  it('keeps the rink and markers and drops tap helpers', () => {
    expect(result.querySelector('#rink')).not.toBeNull()
    expect(result.querySelector('#shot')).not.toBeNull()
    expect(result.querySelector('#hit')).toBeNull()
    expect(result.querySelector('title')).toBeNull()
  })

  it('draws the scorebug with score, shots, status, and logo', () => {
    const bug = result.querySelector('[data-export="scorebug"]')
    for (const part of ['SEA', 'EDM', '4', '2', '31 SOG', '27 SOG', 'FINAL']) expect(bug?.textContent).toContain(part)
    expect(bug?.querySelector('image')?.getAttribute('href')).toBe('/api/team-logo?path=%2Flogos%2Fnhl%2Fsvg%2FSEA_light.svg')
    expect(exportLogoUrl('https://example.com/a.svg')).toBeUndefined()
  })

  it('adds only the scorebug above the rink', () => {
    expect(result.getAttribute('viewBox')).toBe('-75 -245 2550 1514')
    expect(result.textContent).not.toContain('sploosh.ai')
  })

  it('closes with the score bug footer in both team colors', () => {
    const brand = result.querySelector('[data-export="brand"]')
    expect(brand?.textContent).toBe('Sploosh.AI: Hockey Analytics')
    expect(brand?.getAttribute('transform')).toBe('translate(-75 1095)')
    expect(Array.from(brand!.querySelectorAll('polygon'), (p) => p.getAttribute('fill'))).toEqual(['#001628', '#FF4C00', '#f8fafc'])
    expect(brand?.querySelector('image')?.getAttribute('href')).toBe('/sploosh.ai/sploosh-ai-character-transparent.png')
  })

  it('adds the legend and team stats only when asked', () => {
    expect(result.querySelector('[data-export="legend"], [data-export="stats"]')).toBeNull()
    const team = { name: 'Seattle Kraken', goals: 4, shotsOnGoal: 31, missedShots: 7, blockedShots: 12, totalShots: 54 }
    const full = buildShotChartSvg(svg(''), svg(''), { away: { abbrev: 'SEA', color: '#001628', score: 4 }, home: { abbrev: 'EDM', color: '#FF4C00', score: 2 }, period: 'Final' }, 'small', {
      legend: [{ abbrev: 'SEA', color: '#001628' }],
      stats: [team],
    })
    expect(full.querySelector('[data-export="legend"]')?.textContent).toContain('Miss/Block')
    expect(full.querySelector('[data-export="stats"]')?.textContent).toContain('Seattle Kraken')
    expect(full.querySelector('[data-export="stats"]')?.textContent).toContain('54')
    expect(full.getAttribute('viewBox')).toBe('-75 -245 2550 2244')
  })

  it('names the file after the game', () => {
    expect(exportFileName('2026-11-27', 'SEA', 'EDM', 'png')).toBe('2026-11-27-SEA-at-EDM-shot-chart.png')
  })
})

describe('saving an export', () => {
  const source = new Blob(['<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"/>'], { type: 'image/svg+xml;charset=utf-8' })
  const save = () => downloadShotChart(source, 'chart.svg', 'svg')
  const device = (touch: boolean, share?: () => Promise<void>) => {
    window.matchMedia = vi.fn(() => ({ matches: touch }) as MediaQueryList)
    const sheet = vi.fn(share ?? (() => Promise.resolve()))
    Object.assign(navigator, { share: sheet, canShare: () => true })
    URL.createObjectURL = vi.fn(() => 'blob:chart')
    URL.revokeObjectURL = vi.fn()
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {})
    return { sheet, click }
  }
  afterEach(() => vi.restoreAllMocks())

  it('hands a phone the file itself, never an address', async () => {
    const { sheet, click } = device(true)
    expect(await save()).toBe('share_sheet')
    const [data] = sheet.mock.calls[0] as unknown as [ShareData]
    expect(Object.keys(data)).toEqual(['files'])
    expect(data.files![0]).toMatchObject({ name: 'chart.svg', type: 'image/svg+xml' })
    expect(click).not.toHaveBeenCalled()
  })

  it('downloads on a computer', async () => {
    const { sheet, click } = device(false)
    expect(await save()).toBe('download')
    expect(sheet).not.toHaveBeenCalled()
    expect(click).toHaveBeenCalled()
  })

  it('does nothing more when the sheet is closed, and downloads if it cannot open', async () => {
    const closed = device(true, () => Promise.reject(new DOMException('', 'AbortError')))
    expect(await save()).toBe('cancelled')
    expect(closed.click).not.toHaveBeenCalled()
    const refused = device(true, () => Promise.reject(new DOMException('', 'NotAllowedError')))
    expect(await save()).toBe('download')
    expect(refused.click).toHaveBeenCalled()
  })

  it('downloads when the phone will not share that kind of file', async () => {
    const { click } = device(true)
    Object.assign(navigator, { canShare: () => false })
    expect(await save()).toBe('download')
    expect(click).toHaveBeenCalled()
  })
})
