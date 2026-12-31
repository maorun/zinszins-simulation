import { Card, CardContent } from '~/components/ui/card'
import { Collapsible, CollapsibleContent } from '~/components/ui/collapsible'
import { CollapsibleCardHeader } from '~/components/ui/collapsible-card'
import { GrundfreibetragToggle } from './GrundfreibetragToggle'
import { GrundfreibetragInput } from './GrundfreibetragInput'
import { GrundfreibetragInfo } from './GrundfreibetragInfo'
import { GrundfreibetragModeToggle } from './GrundfreibetragModeToggle'
import { EinkommensteuersatzInput } from './EinkommensteuersatzInput'

interface GrundfreibetragConfigurationProps {
  grundfreibetragAktiv: boolean
  grundfreibetragBetrag: number
  grundfreibetragManuell: boolean
  recommendedGrundfreibetrag: number
  planningModeLabel: string
  onGrundfreibetragAktivChange: (value: boolean) => void
  onGrundfreibetragBetragChange: (value: number) => void
  onGrundfreibetragManuellChange: (value: boolean) => void
  // Optional props for Einkommensteuersatz (only needed when Günstigerprüfung is not active)
  guenstigerPruefungAktiv?: boolean
  einkommensteuersatz?: number
  onEinkommensteuersatzChange?: (value: number) => void
}

function GrundfreibetragFields({
  grundfreibetragBetrag,
  grundfreibetragManuell,
  recommendedGrundfreibetrag,
  planningModeLabel,
  onGrundfreibetragBetragChange,
  onGrundfreibetragManuellChange,
}: Pick<
  GrundfreibetragConfigurationProps,
  | 'grundfreibetragBetrag'
  | 'grundfreibetragManuell'
  | 'recommendedGrundfreibetrag'
  | 'planningModeLabel'
  | 'onGrundfreibetragBetragChange'
  | 'onGrundfreibetragManuellChange'
>) {
  return (
    <>
      <GrundfreibetragModeToggle
        grundfreibetragManuell={grundfreibetragManuell}
        onGrundfreibetragManuellChange={onGrundfreibetragManuellChange}
      />

      {grundfreibetragManuell && (
        <GrundfreibetragInput
          grundfreibetragBetrag={grundfreibetragBetrag}
          recommendedGrundfreibetrag={recommendedGrundfreibetrag}
          planningModeLabel={planningModeLabel}
          onGrundfreibetragBetragChange={onGrundfreibetragBetragChange}
        />
      )}

      <GrundfreibetragInfo
        recommendedGrundfreibetrag={recommendedGrundfreibetrag}
        planningModeLabel={planningModeLabel}
        officialMode={!grundfreibetragManuell}
      />
    </>
  )
}

function GrundfreibetragSettings(props: GrundfreibetragConfigurationProps) {
  const { guenstigerPruefungAktiv, einkommensteuersatz, onEinkommensteuersatzChange } = props
  // Show income tax rate input only when:
  // - Günstigerprüfung is NOT active (when it's active, progressive tax is used)
  // - The necessary props are provided
  const showEinkommensteuersatz =
    !guenstigerPruefungAktiv && einkommensteuersatz !== undefined && onEinkommensteuersatzChange !== undefined

  return (
    <>
      <GrundfreibetragFields
        grundfreibetragBetrag={props.grundfreibetragBetrag}
        grundfreibetragManuell={props.grundfreibetragManuell}
        recommendedGrundfreibetrag={props.recommendedGrundfreibetrag}
        planningModeLabel={props.planningModeLabel}
        onGrundfreibetragBetragChange={props.onGrundfreibetragBetragChange}
        onGrundfreibetragManuellChange={props.onGrundfreibetragManuellChange}
      />

      {showEinkommensteuersatz && (
        <EinkommensteuersatzInput
          einkommensteuersatz={einkommensteuersatz}
          onEinkommensteuersatzChange={onEinkommensteuersatzChange}
        />
      )}
    </>
  )
}

export function GrundfreibetragConfiguration(props: GrundfreibetragConfigurationProps) {
  return (
    <Card nestingLevel={1}>
      <Collapsible defaultOpen={false}>
        <CollapsibleCardHeader titleClassName="text-left" simplifiedPadding>
          🏠 Grundfreibetrag-Konfiguration
        </CollapsibleCardHeader>
        <CollapsibleContent>
          <CardContent nestingLevel={1} className="space-y-6">
            <GrundfreibetragToggle
              grundfreibetragAktiv={props.grundfreibetragAktiv}
              onGrundfreibetragAktivChange={props.onGrundfreibetragAktivChange}
            />

            {props.grundfreibetragAktiv && <GrundfreibetragSettings {...props} />}
          </CardContent>
        </CollapsibleContent>
      </Collapsible>
    </Card>
  )
}
