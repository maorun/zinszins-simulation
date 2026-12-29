import { RefObject } from 'react'
import { StickyOverview } from '../planning/StickyOverview'
import { StickyBottomOverview } from '../planning/StickyBottomOverview'
import { HomePageFooter } from './HomePageFooter'

interface HomePageStickyAndFooterProps {
  overviewRef: RefObject<HTMLDivElement | null>
  isLoading: boolean
}

export function HomePageStickyAndFooter({ overviewRef, isLoading }: HomePageStickyAndFooterProps) {
  return (
    <>
      <StickyOverview overviewElementRef={overviewRef} />
      <StickyBottomOverview overviewElementRef={overviewRef} />

      {isLoading && <div className="text-center py-8 text-lg text-gray-600 dark:text-gray-300">⏳ Berechnung läuft...</div>}

      <HomePageFooter />
    </>
  )
}
