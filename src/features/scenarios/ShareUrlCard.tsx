import { useCallback, useEffect, useMemo, useState } from 'react'
import { Check, Copy, Link2 } from 'lucide-react'
import { Button } from '~/components/ui/button'
import { CollapsibleCard, CollapsibleCardContent, CollapsibleCardHeader } from '~/components/ui/collapsible-card'
import { Input } from '~/components/ui/input'
import { buildShareableUrl, type ShareableConfig } from '~/infrastructure/storage/url-config'
import { useInflationConfig, useLifePlanning, useReturnConfig, useSavingsPlan, useTaxConfig } from '~/state'

type CopyStatus = 'idle' | 'copied' | 'error'

function resolveBaseUrl(): string {
  if (typeof window === 'undefined') {
    return 'https://localhost/'
  }
  return window.location.href
}

function resolveFreibetrag(freibetragPerYear: Record<number, number>, startYear: number): number {
  if (typeof freibetragPerYear[startYear] === 'number') {
    return freibetragPerYear[startYear]
  }
  const firstValue = Object.values(freibetragPerYear)[0]
  return typeof firstValue === 'number' ? firstValue : 1000
}

function resolveMonthlySavings(sparplan: ReadonlyArray<{ einzahlung: number }>): number {
  return sparplan.reduce((sum, item) => sum + item.einzahlung, 0)
}

function useShareableUrl(): string {
  const { rendite, returnMode } = useReturnConfig()
  const { startEnd, sparplan } = useSavingsPlan()
  const { steuerlast, teilfreistellungsquote, freibetragPerYear } = useTaxConfig()
  const { inflationAktivSparphase, inflationsrateSparphase } = useInflationConfig()
  const { planningMode } = useLifePlanning()

  return useMemo(() => {
    const config: ShareableConfig = {
      rendite,
      startEnd,
      steuerlast,
      teilfreistellungsquote,
      freibetrag: resolveFreibetrag(freibetragPerYear, startEnd[0]),
      inflationAktivSparphase,
      inflationsrateSparphase,
      returnMode,
      planningMode,
      monthlySavings: resolveMonthlySavings(sparplan),
    }
    return buildShareableUrl(config, resolveBaseUrl())
  }, [
    rendite,
    startEnd,
    steuerlast,
    teilfreistellungsquote,
    freibetragPerYear,
    inflationAktivSparphase,
    inflationsrateSparphase,
    returnMode,
    planningMode,
    sparplan,
  ])
}

function useCopyToClipboard(text: string) {
  const [copyStatus, setCopyStatus] = useState<CopyStatus>('idle')

  useEffect(() => {
    if (copyStatus === 'idle') {
      return undefined
    }
    const timer = window.setTimeout(() => setCopyStatus('idle'), 2500)
    return () => window.clearTimeout(timer)
  }, [copyStatus])

  const handleCopy = useCallback(async () => {
    if (typeof navigator === 'undefined' || !navigator.clipboard?.writeText) {
      setCopyStatus('error')
      return
    }
    try {
      await navigator.clipboard.writeText(text)
      setCopyStatus('copied')
    } catch {
      setCopyStatus('error')
    }
  }, [text])

  return { copyStatus, handleCopy }
}

function ShareUrlFeedback({ status }: { status: CopyStatus }) {
  if (status === 'copied') {
    return (
      <p className="text-xs text-green-700 dark:text-green-400" role="status">
        Link wurde in die Zwischenablage kopiert.
      </p>
    )
  }
  if (status === 'error') {
    return (
      <p className="text-xs text-red-700 dark:text-red-400" role="alert">
        Zwischenablage nicht verfügbar. Bitte Link manuell kopieren.
      </p>
    )
  }
  return null
}

export function ShareUrlCard() {
  const shareUrl = useShareableUrl()
  const { copyStatus, handleCopy } = useCopyToClipboard(shareUrl)

  return (
    <CollapsibleCard navigationId="share-url-card" navigationTitle="Konfiguration teilen">
      <CollapsibleCardHeader>
        <span className="flex items-center gap-2">
          <Link2 className="h-5 w-5 text-blue-600 dark:text-blue-400" />
          <span>Konfiguration als Link teilen</span>
        </span>
      </CollapsibleCardHeader>
      <CollapsibleCardContent>
        <p className="text-sm text-gray-600 dark:text-gray-300">
          Teilen Sie Ihre aktuellen Kerneinstellungen (Rendite, Zeitraum, Steuern, Inflation und Sparrate) über eine
          kompakte URL.
        </p>
        <div className="flex flex-col sm:flex-row gap-2">
          <Input
            type="text"
            readOnly
            value={shareUrl}
            aria-label="Teilbarer Konfigurations-Link"
            className="font-mono text-xs bg-gray-50 dark:bg-slate-900 dark:border-slate-700"
          />
          <Button type="button" onClick={handleCopy} className="shrink-0 gap-2">
            {copyStatus === 'copied' ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
            <span>{copyStatus === 'copied' ? 'Kopiert!' : 'Link kopieren'}</span>
          </Button>
        </div>
        <ShareUrlFeedback status={copyStatus} />
      </CollapsibleCardContent>
    </CollapsibleCard>
  )
}

export default ShareUrlCard
