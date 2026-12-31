import { getGrundfreibetragForYear, LATEST_TAX_YEAR } from '@domain/tax-years'

interface GrundfreibetragInfoProps {
  recommendedGrundfreibetrag: number
  planningModeLabel: string
  /** true: the official value of each tax year applies. false: the manual value applies. */
  officialMode: boolean
}

export function GrundfreibetragInfo({ recommendedGrundfreibetrag, planningModeLabel, officialMode }: GrundfreibetragInfoProps) {
  return (
    <div className="text-sm text-muted-foreground">
      <p>
        Aktueller Grundfreibetrag {LATEST_TAX_YEAR}: €{getGrundfreibetragForYear(LATEST_TAX_YEAR).toLocaleString()} pro
        Person | Empfohlener Wert für {planningModeLabel}: €{recommendedGrundfreibetrag.toLocaleString()}
      </p>
      <p>
        {officialMode
          ? 'Die Simulation verwendet für jedes Entnahmejahr den amtlichen Grundfreibetrag dieses Jahres, multipliziert mit der Personenzahl (Einzelperson/Ehepaar). Er wird sowohl für einheitliche Strategien als auch für geteilte Entsparphasen berücksichtigt.'
          : 'Die Simulation verwendet den manuellen Wert für jedes Entnahmejahr. Der empfohlene Wert gilt für das aktuelle Steuerjahr und den Planungsmodus (Einzelperson/Ehepaar).'}
      </p>
    </div>
  )
}
