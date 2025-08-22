import { useState } from 'react'
import { Link } from 'react-router-dom'

interface Canvas {
  id: string
  title: string
  creator: string
  progress: number
  contributors: number
  timeLeft: string
  status: 'active' | 'completed' | 'auctioning'
  previewColors: string[]
  previewImage?: string
  highestBid?: string
}

const mockCanvases: Canvas[] = [
  {
    id: '0xc86e49b5577fb87dea5f99a69faa3f634cf474c4618cd674c46537e272aeeecd',
    title: 'Test Canvas',
    creator: '0x2c3d...34e4',
    progress: 1,
    contributors: 1,
    timeLeft: 'Active',
    status: 'active',
    previewColors: ['#FF0000', '#00FF00', '#0000FF', '#FFFF00', '#FF00FF', '#00FFFF', '#FFA500', '#800080'],
    previewImage: '/images/pixel-punk1.svg'
  },
  {
    id: '#001',
    title: 'Cosmic Voyage',
    creator: '0x1234...5678',
    progress: 85,
    contributors: 42,
    timeLeft: '23h 45m',
    status: 'active',
    previewColors: ['#FF0000', '#00FF00', '#0000FF', '#FFFF00', '#FF00FF', '#00FFFF', '#FFA500', '#800080'],
    previewImage: '/images/pixel-punk2.svg'
  },
  {
    id: '#002',
    title: 'Digital Dreams',
    creator: '0x9876...4321',
    progress: 100,
    contributors: 67,
    timeLeft: 'Completed',
    status: 'auctioning',
    previewColors: ['#32CD32', '#1E90FF', '#FFD700', '#DC143C', '#FF6347', '#800080', '#FFC0CB', '#A52A2A'],
    previewImage: '/images/pixel-punk3.svg',
    highestBid: '12.5 SUI'
  },
  {
    id: '#003',
    title: 'Neon Nights',
    creator: '0x5555...7777',
    progress: 60,
    contributors: 28,
    timeLeft: '2d 14h',
    status: 'active',
    previewColors: ['#FF00FF', '#00FFFF', '#FFD700', '#32CD32', '#FF0000', '#0000FF', '#FFA500', '#800080'],
    previewImage: '/images/pixel-punk4.svg'
  },
  {
    id: '#004',
    title: 'Retro Waves',
    creator: '0x8888...9999',
    progress: 100,
    contributors: 89,
    timeLeft: 'Sold',
    status: 'completed',
    previewColors: ['#800080', '#FF6347', '#32CD32', '#1E90FF', '#FFD700', '#DC143C', '#FFC0CB', '#A52A2A'],
    previewImage: '/images/pixel-punk5.svg'
  }
]

export default function CanvasList() {
  const [filter, setFilter] = useState<'all' | 'active' | 'completed' | 'auctioning'>('all')
  const [sortBy, setSortBy] = useState<'newest' | 'progress' | 'contributors' | 'ending'>('newest')

  const filteredCanvases = mockCanvases.filter(canvas => {
    if (filter === 'all') return true
    return canvas.status === filter
  })

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active': return 'text-sui-green'
      case 'completed': return 'text-gray-400'
      case 'auctioning': return 'text-sui-orange'
      default: return 'text-gray-400'
    }
  }

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'active': return 'bg-sui-green/20 text-sui-green border-sui-green/30'
      case 'completed': return 'bg-gray-600/20 text-gray-400 border-gray-600/30'
      case 'auctioning': return 'bg-sui-orange/20 text-sui-orange border-sui-orange/30'
      default: return 'bg-gray-600/20 text-gray-400 border-gray-600/30'
    }
  }

  return (
    <div className="max-w-7xl mx-auto">
      <div className="bg-gray-800/50 backdrop-blur-sm border border-gray-700 rounded-xl p-8">
        {/* Header */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8">
          <div>
            <h2 className="text-3xl font-bold text-white mb-2">Canvas Gallery</h2>
            <p className="text-gray-400">Discover and participate in collaborative artworks</p>
          </div>

          {/* Filters and Sort */}
          <div className="flex flex-col sm:flex-row gap-4 mt-4 md:mt-0">
            <div className="flex bg-gray-700/50 rounded-lg p-1">
              {['all', 'active', 'completed', 'auctioning'].map((filterOption) => (
                <button
                  key={filterOption}
                  onClick={() => setFilter(filterOption as any)}
                  className={`px-4 py-2 rounded-md text-sm font-medium transition-all duration-200 capitalize ${
                    filter === filterOption
                      ? 'bg-sui-light-blue text-white'
                      : 'text-gray-400 hover:text-white'
                  }`}
                >
                  {filterOption}
                </button>
              ))}
            </div>

            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as any)}
              className="bg-gray-700/50 border border-gray-600 text-white rounded-lg px-4 py-2 text-sm"
            >
              <option value="newest">Newest</option>
              <option value="progress">By Progress</option>
              <option value="contributors">Most Contributors</option>
              <option value="ending">Ending Soon</option>
            </select>
          </div>
        </div>

        {/* Canvas Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredCanvases.map((canvas) => (
            <Link
              key={canvas.id}
              to={`/canvas/${canvas.id}`}
              className="bg-gray-900/50 border border-gray-700 rounded-lg overflow-hidden hover:border-sui-light-blue/50 transition-all duration-200 group cursor-pointer block"
            >
              {/* Preview */}
              <div className="relative">
                {canvas.previewImage ? (
                  <div className="h-48 bg-gray-800 overflow-hidden">
                    <img 
                      src={canvas.previewImage} 
                      alt={canvas.title}
                      className="w-full h-full object-cover"
                    />
                  </div>
                ) : (
                  <div className="grid grid-cols-8 grid-rows-8 h-48 bg-gray-800">
                    {Array(64).fill(null).map((_, index) => (
                      <div
                        key={index}
                        className="border border-gray-700/30"
                        style={{
                          backgroundColor: canvas.previewColors[index % canvas.previewColors.length]
                        }}
                      />
                    ))}
                  </div>
                )}
                
                {/* Status Badge */}
                <div className={`absolute top-3 right-3 px-3 py-1 rounded-full text-xs font-medium border ${getStatusBadge(canvas.status)}`}>
                  {canvas.status.charAt(0).toUpperCase() + canvas.status.slice(1)}
                </div>

                {/* Progress Overlay */}
                <div className="absolute bottom-0 left-0 right-0 bg-black/60 p-3">
                  <div className="flex justify-between items-center mb-2">
                    <span className="text-white text-sm font-medium">Progress</span>
                    <span className="text-sui-light-blue text-sm font-bold">{canvas.progress}%</span>
                  </div>
                  <div className="bg-gray-700 rounded-full h-2 overflow-hidden">
                    <div 
                      className="bg-gradient-to-r from-sui-light-blue to-sui-purple h-full transition-all duration-500"
                      style={{ width: `${canvas.progress}%` }}
                    />
                  </div>
                </div>
              </div>

              {/* Info */}
              <div className="p-6">
                <div className="flex justify-between items-start mb-3">
                  <h3 className="text-lg font-semibold text-white group-hover:text-sui-light-blue transition-colors duration-200">
                    {canvas.title}
                  </h3>
                  <span className="text-gray-400 text-sm font-mono">{canvas.id}</span>
                </div>

                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-gray-400">Creator:</span>
                    <span className="text-white font-mono">{canvas.creator}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-400">Contributors:</span>
                    <span className="text-sui-green">{canvas.contributors} artists</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-400">Time Left:</span>
                    <span className={getStatusColor(canvas.status)}>{canvas.timeLeft}</span>
                  </div>
                  {canvas.highestBid && (
                    <div className="flex justify-between">
                      <span className="text-gray-400">Highest Bid:</span>
                      <span className="text-sui-orange font-semibold">{canvas.highestBid}</span>
                    </div>
                  )}
                </div>

                {/* Action Button */}
                <div className="mt-4">
                  {canvas.status === 'active' && (
                    <button className="w-full bg-gradient-to-r from-sui-light-blue to-sui-purple hover:from-sui-purple hover:to-sui-light-blue text-white font-medium py-2 rounded-lg transition-all duration-200">
                      Join Canvas
                    </button>
                  )}
                  {canvas.status === 'auctioning' && (
                    <button className="w-full bg-gradient-to-r from-sui-orange to-yellow-600 hover:from-yellow-600 hover:to-sui-orange text-white font-medium py-2 rounded-lg transition-all duration-200">
                      Place Bid
                    </button>
                  )}
                  {canvas.status === 'completed' && (
                    <button className="w-full border border-gray-600 hover:border-gray-400 text-gray-300 hover:text-white font-medium py-2 rounded-lg transition-all duration-200">
                      View NFT
                    </button>
                  )}
                </div>
              </div>
            </Link>
          ))}
        </div>

        {/* Empty State */}
        {filteredCanvases.length === 0 && (
          <div className="text-center py-12">
            <div className="w-16 h-16 bg-gray-700 rounded-full flex items-center justify-center mx-auto mb-4">
              <svg className="w-8 h-8 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 21a4 4 0 01-4-4V5a2 2 0 012-2h4a2 2 0 012 2v12a4 4 0 01-4 4zM21 5a2 2 0 00-2-2h-4a2 2 0 00-2 2v6a2 2 0 002 2h4a2 2 0 002-2V5z" />
              </svg>
            </div>
            <h3 className="text-xl font-semibold text-gray-400 mb-2">No canvases found</h3>
            <p className="text-gray-500">Try adjusting your filters or create a new canvas</p>
          </div>
        )}
      </div>
    </div>
  )
}