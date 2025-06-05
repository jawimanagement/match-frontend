// import "@ant-design/v5-patch-for-react-19"
// import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'
import GlobalProvider from './context/GlobalProvider'
import ErrorBoundary from "./component/ErrorBoundary"

createRoot(document.getElementById('root')).render(
  <ErrorBoundary>
    {/* @ts-ignore */}
    {import.meta.env.MODE === "development" ? (
      // <StrictMode>
      <GlobalProvider>
        <App />
      </GlobalProvider>
      // </StrictMode>
    ) : (
      <GlobalProvider>
        <App />
      </GlobalProvider>
    )}
  </ErrorBoundary>
)
