/**
 * ========================================================
 * VITE FRONTEND CONFIGURATION CORE
 * ENGINEERED & OWNED BY: Karan | B.Tech CSE
 * ACADEMIC SUBMISSION REFERENCE: GENAI-WORKSPACE-2026
 * ========================================================
 */
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
})
