import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import path from 'path'

const VENDOR_CHUNK_RULES: ReadonlyArray<readonly [string, readonly string[]]> = [
  [
    'react-vendor',
    ['node_modules/react/', 'node_modules/react-dom/', 'node_modules/react-router', 'node_modules/scheduler/'],
  ],
  ['radix-ui', ['node_modules/@radix-ui/']],
  ['charts', ['node_modules/chart.js', 'node_modules/react-chartjs-2', 'node_modules/chartjs-']],
  ['forms', ['node_modules/react-hook-form', 'node_modules/@hookform/resolvers', 'node_modules/zod']],
  ['icons', ['node_modules/lucide-react']],
  [
    'ui-utils',
    [
      'node_modules/sonner',
      'node_modules/clsx',
      'node_modules/tailwind-merge',
      'node_modules/class-variance-authority',
    ],
  ],
  ['three-core', ['node_modules/three/build/three.core']],
  ['three-module', ['node_modules/three/']],
  [
    'three-ecosystem',
    [
      'node_modules/@react-three/',
      'node_modules/three-stdlib/',
      'node_modules/troika-',
      'node_modules/suspend-react',
      'node_modules/its-fine',
    ],
  ],
]

function getManualChunk(id: string): string | undefined {
  if (id.includes('/src/domain/')) {
    return 'domain'
  }
  if (!id.includes('node_modules')) {
    return undefined
  }
  const match = VENDOR_CHUNK_RULES.find(([, patterns]) => patterns.some(pattern => id.includes(pattern)))
  return match?.[0]
}

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '~': path.resolve(__dirname, './src'),
      '@domain': path.resolve(__dirname, './src/domain'),
    },
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks: getManualChunk,
      },
    },
    // Optimize chunk size
    chunkSizeWarningLimit: 600,
  },
})
