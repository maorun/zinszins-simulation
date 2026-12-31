import { Label } from '~/components/ui/label'
import { Switch } from '~/components/ui/switch'

interface GrundfreibetragModeToggleProps {
  grundfreibetragManuell: boolean
  onGrundfreibetragManuellChange: (value: boolean) => void
}

/** Switch between the official value of each tax year (on) and a manual value (off). */
export function GrundfreibetragModeToggle({
  grundfreibetragManuell,
  onGrundfreibetragManuellChange,
}: GrundfreibetragModeToggleProps) {
  return (
    <div className="flex items-center justify-between p-3 border rounded-lg">
      <div className="space-y-1">
        <Label htmlFor="grundfreibetragOffiziell" className="font-medium">
          Offizieller Wert je Steuerjahr
        </Label>
        <p className="text-sm text-muted-foreground">
          Verwendet für jedes Entnahmejahr den amtlichen Grundfreibetrag nach § 32a EStG. Ausgeschaltet gilt ein
          manueller Wert für alle Jahre.
        </p>
      </div>
      <Switch
        id="grundfreibetragOffiziell"
        checked={!grundfreibetragManuell}
        onCheckedChange={checked => onGrundfreibetragManuellChange(!checked)}
      />
    </div>
  )
}
