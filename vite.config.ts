import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  test: {
    // The engine test suite is added with the first engine module; until then
    // `npm run test:run` must still exit 0 so CI stays green on the foundation.
    passWithNoTests: true,
  },
})
