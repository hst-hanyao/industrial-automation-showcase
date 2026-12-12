import react from '@vitejs/plugin-react'
import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vitest/config'
import { notesPlugin } from './scripts/notes-plugin.ts'
import { siteAccessPlugin } from './scripts/site-access.ts'
import { showcaseMedia } from './scripts/showcase-media.ts'

export default defineConfig({
  base: './',
  plugins: [
    siteAccessPlugin(),
    showcaseMedia(),
    notesPlugin(),
    react(),
  ],
  build: {
    chunkSizeWarningLimit: 250,
    reportCompressedSize: true,
    rolldownOptions: {
      input: {
        main: fileURLToPath(new URL('./index.html', import.meta.url)),
        capabilityMap: fileURLToPath(new URL('./capability-map/index.html', import.meta.url)),
        handling: fileURLToPath(new URL('./waferplt/robots/index.html', import.meta.url)),
      },
      // rolldown only accepts the function form of manualChunks (the object form
      // used by Rollup is rejected). Normalise separators so this also works on
      // Windows. ScrollTrigger is deliberately left out of the shared gsap group
      // so the plugin stays in the lazy HMI chunk instead of the first screen.
      output: {
        manualChunks(id: string) {
          const path = id.replace(/\\/g, '/')
          if (path.includes('/node_modules/react/') || path.includes('/node_modules/react-dom/') || path.includes('/node_modules/scheduler/')) return 'react'
          if (path.includes('/node_modules/react-router') || path.includes('/node_modules/@remix-run/')) return 'router'
          if (path.includes('/node_modules/gsap/') || path.includes('/node_modules/@gsap/')) {
            if (path.includes('ScrollTrigger')) return undefined
            return 'gsap'
          }
          if (/\/(react-markdown|remark-gfm|remark-parse|remark-rehype|rehype-raw|unified|unist-util|vfile|micromark|mdast-util|hast-util|decode-named-character-reference|character-entities|property-information|space-separated-tokens|comma-separated-tokens|html-url-attributes|ccount|escape-string-regexp|bail|devlop|is-plain-obj|trim-lines|trough|zwitch|longest-streak|markdown-table|web-namespaces|html-void-elements|inline-style-parser|style-to-object)\//.test(path)) return 'markdown'
          if (path.includes('/src/plc/architecture-data.json')) return 'plc-architecture-core'
          if (path.includes('/src/plc/architecture-nodes-a.json')) return 'plc-architecture-nodes-a'
          if (path.includes('/src/plc/architecture-nodes-b.json')) return 'plc-architecture-nodes-b'
          return undefined
        },
      },
    },
  },
  server: {
    host: '127.0.0.1',
  },
  preview: {
    host: '127.0.0.1',
    port: 4173,
    strictPort: true,
  },
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
    passWithNoTests: false,
  },
})
