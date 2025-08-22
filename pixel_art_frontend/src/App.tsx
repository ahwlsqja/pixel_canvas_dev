import '@mysten/dapp-kit/dist/index.css'
import { useState } from 'react'
import { WalletProvider } from '@/components/WalletProvider'
import Header from '@/components/Header'
import Hero from '@/components/Hero'
import CanvasGrid from '@/components/CanvasGrid'
import CanvasList from '@/components/CanvasList'
import Stats from '@/components/Stats'

function App() {
  const [activeSection, setActiveSection] = useState<'create' | 'browse' | 'stats'>('create')

  return (
    <WalletProvider>
      <main className="min-h-screen bg-gradient-to-b from-sui-bg via-gray-900 to-sui-bg">
        <Header />
        <Hero />
        
        {/* Navigation Tabs */}
        <div className="container mx-auto px-6 py-8">
          <div className="flex justify-center mb-8">
            <div className="bg-gray-800/50 backdrop-blur-sm rounded-lg p-1 border border-gray-700">
              <button
                onClick={() => setActiveSection('create')}
                className={`px-6 py-3 rounded-md transition-all duration-200 ${
                  activeSection === 'create'
                    ? 'bg-sui-light-blue text-white shadow-lg'
                    : 'text-gray-400 hover:text-white hover:bg-gray-700/50'
                }`}
              >
                Create Art
              </button>
              <button
                onClick={() => setActiveSection('browse')}
                className={`px-6 py-3 rounded-md transition-all duration-200 ${
                  activeSection === 'browse'
                    ? 'bg-sui-light-blue text-white shadow-lg'
                    : 'text-gray-400 hover:text-white hover:bg-gray-700/50'
                }`}
              >
                Browse Canvas
              </button>
              <button
                onClick={() => setActiveSection('stats')}
                className={`px-6 py-3 rounded-md transition-all duration-200 ${
                  activeSection === 'stats'
                    ? 'bg-sui-light-blue text-white shadow-lg'
                    : 'text-gray-400 hover:text-white hover:bg-gray-700/50'
                }`}
              >
                Statistics
              </button>
            </div>
          </div>

          {/* Content Sections */}
          {activeSection === 'create' && <CanvasGrid />}
          {activeSection === 'browse' && <CanvasList />}
          {activeSection === 'stats' && <Stats />}
        </div>
      </main>
    </WalletProvider>
  )
}

export default App