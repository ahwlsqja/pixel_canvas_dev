import '@mysten/dapp-kit/dist/index.css'
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom'
import { Toaster } from 'react-hot-toast'
import { WalletProvider } from '@/components/WalletProvider'
import Header from '@/components/Header'
import HomePage from '@/pages/HomePage'
import CreateCanvasPage from '@/pages/CreateCanvasPage'
import CanvasPage from '@/pages/CanvasPage'
import BrowsePage from '@/pages/BrowsePage'
import AuctionPage from '@/pages/AuctionPage'
import LeaderboardPage from '@/pages/LeaderboardPage'

function App() {
  return (
    <WalletProvider>
      <Router>
        <main className="min-h-screen bg-gradient-to-b from-sui-bg via-gray-900 to-sui-bg">
          <Header />
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/create" element={<CreateCanvasPage />} />
            <Route path="/canvas/:canvasId" element={<CanvasPage />} />
            <Route path="/browse" element={<BrowsePage />} />
            <Route path="/auction" element={<AuctionPage />} />
            <Route path="/leaderboard" element={<LeaderboardPage />} />
          </Routes>
          <Toaster 
            position="bottom-right"
            toastOptions={{
              style: {
                background: '#374151',
                color: '#fff',
                border: '1px solid #4B5563',
              },
            }}
          />
        </main>
      </Router>
    </WalletProvider>
  )
}

export default App