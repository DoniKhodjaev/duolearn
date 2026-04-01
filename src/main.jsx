import React from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import App from './App'
import { AchievementsProvider } from './context/AchievementsContext'
import { ThemeProvider } from './context/ThemeContext'
import './index.css'

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <BrowserRouter basename="/duolearn-ai">
      <ThemeProvider>
        <AchievementsProvider>
          <App />
        </AchievementsProvider>
      </ThemeProvider>
    </BrowserRouter>
  </React.StrictMode>
)
