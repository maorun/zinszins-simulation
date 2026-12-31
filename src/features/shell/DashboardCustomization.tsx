import { Settings } from 'lucide-react'
import { Button } from '../../components/ui/button'
import { Dialog, DialogContent, DialogTrigger } from '../../components/ui/dialog'
import type { DashboardSectionId, SectionPreference } from '~/infrastructure/storage/dashboard-preferences'
import { DialogContentInner } from './dashboard-customization/DialogContentInner'
import { useDashboardCustomization } from './dashboard-customization/useDashboardCustomization'

interface DashboardCustomizationProps {
  preferences: SectionPreference[]
  onVisibilityChange: (sectionId: DashboardSectionId, visible: boolean) => void
  onOrderChange: (sectionIds: DashboardSectionId[]) => void
  stickyHeaderVisible?: boolean
  stickyFooterVisible?: boolean
  onStickyHeaderVisibilityChange?: (visible: boolean) => void
  onStickyFooterVisibilityChange?: (visible: boolean) => void
  onApplyMinimalist?: () => void
  onShowAll?: () => void
  onReset: () => void
}

export function DashboardCustomization({
  preferences,
  onVisibilityChange,
  onOrderChange,
  stickyHeaderVisible,
  stickyFooterVisible,
  onStickyHeaderVisibilityChange,
  onStickyFooterVisibilityChange,
  onApplyMinimalist,
  onShowAll,
  onReset,
}: DashboardCustomizationProps) {
  const customization = useDashboardCustomization(preferences, onOrderChange)

  return (
    <Dialog open={customization.isOpen} onOpenChange={customization.setIsOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm" className="gap-2">
          <Settings className="h-4 w-4" />
          Dashboard anpassen
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
        <DialogContentInner
          sortedPreferences={customization.sortedPreferences}
          visibleCount={customization.visibleCount}
          draggedIndex={customization.draggedIndex}
          draggedOverIndex={customization.draggedOverIndex}
          onDragStart={customization.handleDragStart}
          onDragOver={customization.handleDragOver}
          onDragEnd={customization.handleDragEnd}
          onDragLeave={customization.handleDragLeave}
          onMoveUp={customization.moveUp}
          onMoveDown={customization.moveDown}
          onVisibilityChange={onVisibilityChange}
          stickyHeaderVisible={stickyHeaderVisible}
          stickyFooterVisible={stickyFooterVisible}
          onStickyHeaderVisibilityChange={onStickyHeaderVisibilityChange}
          onStickyFooterVisibilityChange={onStickyFooterVisibilityChange}
          onApplyMinimalist={onApplyMinimalist}
          onShowAll={onShowAll}
          onReset={onReset}
          onClose={() => customization.setIsOpen(false)}
        />
      </DialogContent>
    </Dialog>
  )
}
