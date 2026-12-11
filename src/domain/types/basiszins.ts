export interface BasiszinsData {
  year: number
  rate: number
  source: 'api' | 'manual' | 'fallback'
  lastUpdated?: string
}

export interface BasiszinsConfiguration {
  [year: number]: BasiszinsData
}
