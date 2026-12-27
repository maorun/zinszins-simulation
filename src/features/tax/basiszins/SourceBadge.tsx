interface SourceBadgeProps {
  source: 'api' | 'manual' | 'fallback'
}

/**
 * Renders a badge indicating the source of the basiszins data
 */
export function SourceBadge({ source }: SourceBadgeProps) {
  const styles = {
    api: 'bg-green-100 text-green-800',
    manual: 'bg-blue-100 text-blue-800',
    fallback: 'bg-gray-100 text-gray-800',
  }

  const labels = {
    api: '🏛️ Bundesbank-API',
    manual: '✏️ Manuell',
    fallback: '📋 Offizielle Tabelle',
  }

  const descriptions = {
    api: 'Automatisch über die Deutsche Bundesbank SDMX-API abgerufen',
    manual: 'Manuell vom Benutzer eingetragen',
    fallback: 'Lokale offizielle BMF-Basiszins-Tabelle (Fallback)',
  }

  const styleClass = styles[source] || styles.fallback
  const label = labels[source] || labels.fallback
  const description = descriptions[source] || descriptions.fallback

  return (
    <span
      title={description}
      data-source={source}
      className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${styleClass}`}
    >
      {label}
    </span>
  )
}
