import { Eye, Minimize2, RotateCcw } from 'lucide-react'
import { Button } from '../../../components/ui/button'
import { DialogFooter } from '../../../components/ui/dialog'

interface DialogFooterSectionProps {
  onApplyMinimalist?: () => void
  onShowAll?: () => void
  onReset: () => void
  onClose: () => void
}

export function DialogFooterSection({ onApplyMinimalist, onShowAll, onReset, onClose }: DialogFooterSectionProps) {
  return (
    <DialogFooter className="flex-col sm:flex-row gap-2">
      <div className="flex flex-wrap gap-2 mr-auto">
        {onApplyMinimalist && (
          <Button variant="outline" onClick={onApplyMinimalist} className="gap-2">
            <Minimize2 className="h-4 w-4" />
            Minimalistisch
          </Button>
        )}

        {onShowAll && (
          <Button variant="outline" onClick={onShowAll} className="gap-2">
            <Eye className="h-4 w-4" />
            Alle einblenden
          </Button>
        )}

        <Button variant="outline" onClick={onReset} className="gap-2">
          <RotateCcw className="h-4 w-4" />
          Zurücksetzen
        </Button>
      </div>

      <Button onClick={onClose}>Fertig</Button>
    </DialogFooter>
  )
}
