import { fileURLToPath, URL } from 'node:url'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  build: {
    rolldownOptions: {
      output: {
        // Supabase (sign-in and the database) gets its own file next to the web app, so neither file
        // goes over Vite's 500 kB warning. The landing page loads neither.
        codeSplitting: {
          groups: [{ name: 'supabase', test: /node_modules[\\/]@supabase[\\/]/ }],
        },
      },
    },
  },
  // Unit tests (npm test). A fixed time zone, so date tests give the same result on every computer.
  test: {
    include: ['src/**/*.test.ts'],
    env: { TZ: 'Asia/Manila' },
  },
})