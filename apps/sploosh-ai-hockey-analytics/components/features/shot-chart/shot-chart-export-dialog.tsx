'use client'

import { useEffect, useRef, useState } from 'react'
import Image from 'next/image'
import { downloadShotChart, renderShotChart, type ExportFormat, type ExportOptions, type ExportOutcome } from '@/lib/shot-chart-export'

interface ShotChartExportDialogProps {
  /** Builds the chart as it looks now, with the chosen scorebug and extras */
  build: (options: ExportOptions) => SVGSVGElement | null
  fileName: (format: ExportFormat) => string
  onExported: (format: ExportFormat, options: ExportOptions, method: Exclude<ExportOutcome, 'cancelled'>) => void
  onClose: () => void
}

const choice = 'min-h-[44px] flex-1 px-3 text-sm font-medium rounded-md border border-border transition-colors'

export function ShotChartExportDialog({ build, fileName, onExported, onClose }: ShotChartExportDialogProps) {
  const [options, setOptions] = useState<ExportOptions>({ size: 'small', legend: false, stats: false })
  const { size } = options
  const [preview, setPreview] = useState<{ url: string; source: Blob } | null>(null)
  const [failed, setFailed] = useState(false)
  const closeRef = useRef<HTMLButtonElement>(null)
  // A live game keeps refreshing the page. The preview holds still until the size changes, and then
  // takes the latest build when a choice changes, so the scorebug and the markers are from the same moment
  const buildRef = useRef(build)
  useEffect(() => {
    buildRef.current = build
  })

  useEffect(() => {
    closeRef.current?.focus()
  }, [])

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => event.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  useEffect(() => {
    let current = true
    let url: string | undefined
    setPreview(null)
    setFailed(false)
    const svg = buildRef.current(options)
    if (!svg) return setFailed(true)
    renderShotChart(svg)
      .then((source) => {
        if (!current) return
        url = URL.createObjectURL(source)
        setPreview({ url, source })
      })
      .catch(() => current && setFailed(true))
    return () => {
      current = false
      if (url) URL.revokeObjectURL(url)
    }
  }, [options])

  const download = async (format: ExportFormat) => {
    if (!preview) return
    setFailed(false)
    try {
      const outcome = await downloadShotChart(preview.source, fileName(format), format)
      if (outcome !== 'cancelled') onExported(format, options, outcome)
    } catch (error) {
      console.error('Failed to export the shot chart:', error)
      setFailed(true)
    }
  }

  return (
    <div className="fixed inset-0 z-60 flex items-center justify-center bg-black/60 p-3" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Export shot chart"
        className="flex max-h-full w-full max-w-3xl flex-col gap-3 overflow-y-auto rounded-lg bg-background p-3 shadow-xl sm:p-4"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-base font-semibold">Export shot chart</h2>
          <button ref={closeRef} type="button" onClick={onClose} className="min-h-[44px] rounded-md px-3 text-sm font-medium hover:bg-muted">
            Close
          </button>
        </div>

        <div className="flex min-h-[140px] items-center justify-center rounded-md border border-border bg-white">
          {preview ? (
            <Image src={preview.url} alt="Preview of the exported shot chart" width={2550} height={1340} unoptimized className="h-auto max-h-[50vh] w-full object-contain" />
          ) : (
            !failed && <span className="text-sm text-neutral-600">Preparing the preview...</span>
          )}
        </div>

        <div role="group" aria-label="Scorebug size" className="flex gap-2">
          {(['small', 'large'] as const).map((option) => (
            <button
              key={option}
              type="button"
              aria-pressed={size === option}
              onClick={() => setOptions({ ...options, size: option })}
              className={`${choice} ${size === option ? 'bg-primary text-primary-foreground' : 'hover:bg-muted'}`}
            >
              {option === 'small' ? 'Small scorebug' : 'Large scorebug'}
            </button>
          ))}
        </div>

        <div role="group" aria-label="Include" className="flex gap-2">
          {(['legend', 'stats'] as const).map((extra) => (
            <label key={extra} className={`${choice} flex cursor-pointer items-center justify-center gap-2 hover:bg-muted`}>
              <input
                type="checkbox"
                checked={options[extra]}
                onChange={(event) => setOptions({ ...options, [extra]: event.target.checked })}
                className="h-4 w-4"
              />
              {extra === 'legend' ? 'Legend' : 'Team stats'}
            </label>
          ))}
        </div>

        <div role="group" aria-label="Save or share" className="flex gap-2">
          {(['svg', 'png', 'jpg'] as const).map((format) => (
            <button key={format} type="button" disabled={!preview} onClick={() => download(format)} className={`${choice} hover:bg-muted disabled:opacity-50`}>
              {format.toUpperCase()}
            </button>
          ))}
        </div>
        {failed && (
          <p role="alert" className="text-sm text-red-600">The export did not work. Please try again.</p>
        )}
      </div>
    </div>
  )
}
