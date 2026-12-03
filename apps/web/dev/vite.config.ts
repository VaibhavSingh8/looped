import { defineConfig, mergeConfig } from 'vite'
import base from '../vite.config'

// Dev-only build of gallery.html for design QA.
export default mergeConfig(base, defineConfig({ build: { outDir: 'dist-gallery', rollupOptions: { input: 'dev/gallery.html' } } }))
