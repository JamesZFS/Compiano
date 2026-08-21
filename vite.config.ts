import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

export default defineConfig({
  plugins: [vue()],
  // host: true so the iPad can reach the dev server over the LAN.
  server: { host: true, port: 5173 },
})
