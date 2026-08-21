import { createApp } from 'vue'
import App from './App.vue'
import './ui/styles.css'

// Development affordance: ?mock swaps in a fake device with a computer-keyboard
// keybed and Tone.js for a speaker. Never present in a production build.
if (import.meta.env.DEV && location.search.includes('mock')) {
  const { installMockDevice } = await import('./mock/mockDevice')
  installMockDevice()
}

createApp(App).mount('#app')
