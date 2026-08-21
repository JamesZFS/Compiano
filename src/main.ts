import { createApp } from 'vue'
import App from './App.vue'
import './ui/styles.css'

// Development affordance: ?mock swaps in a fake device so the UI can be worked
// on without the piano attached. Never present in a production build.
if (import.meta.env.DEV && location.search.includes('mock')) {
  const { installMockDevice } = await import('./midi/mockDevice')
  installMockDevice()
}

createApp(App).mount('#app')
