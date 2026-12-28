import { logError } from '~/utils/logger'

/**
 * Helper function to handle the common DOM manipulation logic for file downloads
 */
function downloadBlobAsFile(blob: Blob, filename: string, setCharsetAttribute = false): void {
  const url = URL.createObjectURL(blob)

  const link = document.createElement('a')
  link.href = url
  link.download = filename

  // Only set charset attribute if requested and setAttribute method exists (avoid test issues)
  if (setCharsetAttribute && typeof link.setAttribute === 'function') {
    link.setAttribute('charset', 'utf-8')
  }

  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)

  URL.revokeObjectURL(url)
}

/**
 * Download text content as file
 */
export function downloadTextAsFile(content: string, filename: string, mimeType = 'text/plain'): void {
  // For CSV files, use a more robust UTF-8 encoding approach
  if (filename.endsWith('.csv')) {
    // Convert string to UTF-8 byte array and add UTF-8 BOM for CSV compatibility
    const BOM = new Uint8Array([0xef, 0xbb, 0xbf]) // UTF-8 BOM bytes
    const encoder = new TextEncoder()
    const contentBytes = encoder.encode(content)

    // Combine BOM and content
    const combinedArray = new Uint8Array(BOM.length + contentBytes.length)
    combinedArray.set(BOM)
    combinedArray.set(contentBytes, BOM.length)

    const blob = new Blob([combinedArray], {
      type: 'text/csv;charset=utf-8',
    })

    downloadBlobAsFile(blob, filename)
  } else {
    // For non-CSV files, use the existing approach with string BOM
    const BOM = '\uFEFF'
    const contentWithBOM = BOM + content

    const finalMimeType = mimeType.includes('charset') ? mimeType : `${mimeType};charset=utf-8`

    const blob = new Blob([contentWithBOM], {
      type: finalMimeType,
      endings: 'native',
    })

    downloadBlobAsFile(blob, filename, true)
  }
}

/**
 * Copy text content to clipboard
 */
export async function copyTextToClipboard(content: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(content)
    return true
  } catch (error) {
    logError('Failed to copy to clipboard:', 'data-export', error instanceof Error ? error : undefined)
    return false
  }
}
