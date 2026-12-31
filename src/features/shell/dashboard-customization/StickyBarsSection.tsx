import { Card, CardHeader } from '../../../components/ui/card'
import { Label } from '../../../components/ui/label'
import { Separator } from '../../../components/ui/separator'
import { Switch } from '../../../components/ui/switch'
import { generateFormId } from '../../../utils/unique-id'

interface StickyBarToggleRowProps {
  id: string
  label: string
  description: string
  visible: boolean
  onChange: (visible: boolean) => void
}

function StickyBarToggleRow({ id, label, description, visible, onChange }: StickyBarToggleRowProps) {
  const switchId = generateFormId('dashboard-customization', id, 'visibility')

  return (
    <Card className={!visible ? 'opacity-60' : ''}>
      <CardHeader className="p-4">
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-1">
            <div className="font-medium text-sm">{label}</div>
            <p className="text-xs text-muted-foreground">{description}</p>
          </div>
          <div className="flex items-center gap-2 pt-1">
            <Switch id={switchId} checked={visible} onCheckedChange={onChange} aria-label={label} />
            <Label htmlFor={switchId} className="sr-only">
              {visible ? 'Ausblenden' : 'Einblenden'}
            </Label>
          </div>
        </div>
      </CardHeader>
    </Card>
  )
}

interface StickyBarsSectionProps {
  stickyHeaderVisible: boolean
  stickyFooterVisible: boolean
  onStickyHeaderVisibilityChange?: (visible: boolean) => void
  onStickyFooterVisibilityChange?: (visible: boolean) => void
}

/**
 * Independent toggles for sticky header and sticky footer visibility
 */
export function StickyBarsSection({
  stickyHeaderVisible,
  stickyFooterVisible,
  onStickyHeaderVisibilityChange,
  onStickyFooterVisibilityChange,
}: StickyBarsSectionProps) {
  if (!onStickyHeaderVisibilityChange && !onStickyFooterVisibilityChange) {
    return null
  }

  return (
    <div className="space-y-2 pt-2">
      <Separator />
      <div className="text-sm font-medium text-muted-foreground">Fixierte Leisten</div>
      <div className="space-y-2">
        {onStickyHeaderVisibilityChange && (
          <StickyBarToggleRow
            id="sticky-header"
            label="Sticky-Header"
            description="Fixierte Ansparphase-Übersicht am oberen Bildschirmrand"
            visible={stickyHeaderVisible}
            onChange={onStickyHeaderVisibilityChange}
          />
        )}
        {onStickyFooterVisibilityChange && (
          <StickyBarToggleRow
            id="sticky-footer"
            label="Sticky-Footer"
            description="Fixierte Entsparphase-Übersicht am unteren Bildschirmrand"
            visible={stickyFooterVisible}
            onChange={onStickyFooterVisibilityChange}
          />
        )}
      </div>
    </div>
  )
}
