import React from 'react'
import { Separator } from '../../../components/ui/separator'
import type { DashboardSectionId, SectionPreference } from '~/infrastructure/storage/dashboard-preferences'
import { DialogHeaderSection } from './DialogHeaderSection'
import { DialogFooterSection } from './DialogFooterSection'
import { SectionList } from './SectionList'
import { StickyBarsSection } from './StickyBarsSection'

interface DialogContentInnerProps {
  sortedPreferences: SectionPreference[]
  visibleCount: number
  draggedIndex: number | null
  draggedOverIndex: number | null
  onDragStart: (index: number) => void
  onDragOver: (e: React.DragEvent, index: number) => void
  onDragEnd: () => void
  onDragLeave: () => void
  onMoveUp: (index: number) => void
  onMoveDown: (index: number) => void
  onVisibilityChange: (sectionId: DashboardSectionId, visible: boolean) => void
  stickyHeaderVisible?: boolean
  stickyFooterVisible?: boolean
  onStickyHeaderVisibilityChange?: (visible: boolean) => void
  onStickyFooterVisibilityChange?: (visible: boolean) => void
  onApplyMinimalist?: () => void
  onShowAll?: () => void
  onReset: () => void
  onClose: () => void
}

export function DialogContentInner(props: DialogContentInnerProps) {
  const { sortedPreferences, visibleCount, onApplyMinimalist, onShowAll, onReset, onClose } = props
  return (
    <>
      <DialogHeaderSection visibleCount={visibleCount} />

      <div className="space-y-2">
        <div className="flex items-center justify-between text-sm text-muted-foreground">
          <span>
            {visibleCount} von {sortedPreferences.length} Bereichen sichtbar
          </span>
        </div>

        <Separator />

        <SectionList
          sortedPreferences={sortedPreferences}
          visibleCount={visibleCount}
          draggedIndex={props.draggedIndex}
          draggedOverIndex={props.draggedOverIndex}
          onDragStart={props.onDragStart}
          onDragOver={props.onDragOver}
          onDragEnd={props.onDragEnd}
          onDragLeave={props.onDragLeave}
          onMoveUp={props.onMoveUp}
          onMoveDown={props.onMoveDown}
          onVisibilityChange={props.onVisibilityChange}
        />

        <StickyBarsSection
          stickyHeaderVisible={props.stickyHeaderVisible ?? true}
          stickyFooterVisible={props.stickyFooterVisible ?? true}
          onStickyHeaderVisibilityChange={props.onStickyHeaderVisibilityChange}
          onStickyFooterVisibilityChange={props.onStickyFooterVisibilityChange}
        />
      </div>

      <DialogFooterSection
        onApplyMinimalist={onApplyMinimalist}
        onShowAll={onShowAll}
        onReset={onReset}
        onClose={onClose}
      />
    </>
  )
}
