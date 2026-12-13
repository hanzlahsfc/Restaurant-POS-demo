import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App'
import { useStore } from './lib/store'

function applyTheme(theme: 'dark' | 'light' | undefined) {
  const next = theme ?? 'dark'
  document.documentElement.classList.toggle('dark', next === 'dark')
  document.documentElement.style.colorScheme = next
}

// Apply the persisted theme before first paint.
applyTheme(useStore.getState().settings?.theme)

// Keep <html> in sync whenever settings change (theme toggle, reset demo…).
let lastTheme = useStore.getState().settings?.theme
useStore.subscribe((state) => {
  const theme = state.settings?.theme
  if (theme !== lastTheme) {
    lastTheme = theme
    applyTheme(theme)
  }
})

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
