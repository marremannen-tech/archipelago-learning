import { defineConfig } from 'vite'

// Keep the static build portable between a site root and a course subdirectory.
export default defineConfig({ base: './' })
