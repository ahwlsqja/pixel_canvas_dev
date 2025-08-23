import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { useSuiClient } from '@mysten/dapp-kit'
import { formatAddress, numberToColor, getTimeRemaining, TOTAL_PIXELS } from '@/utils/sui'

interface Canvas {
  id: string
  title: string
  creator: string
  progress: number
  contributors: number
  timeLeft: string
  status: 'active' | 'completed' | 'auctioning' | 'ended' | 'settled' | 'transferred'
  previewColors: string[]
  highestBid?: string
  creationTime?: number
  auctionWinner?: string
  isTransferred?: boolean
}

export default function CanvasList() {
  const client = useSuiClient()
  const [filter, setFilter] = useState<'all' | 'active' | 'completed' | 'auctioning' | 'ended' | 'settled'>('all')
  const [sortBy, setSortBy] = useState<'newest' | 'progress' | 'contributors' | 'ending'>('newest')
  const [canvases, setCanvases] = useState<Canvas[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  // Fetch all on-chain canvases
  const fetchCanvases = async () => {
    setLoading(true)
    setError(null)
    
    try {
      console.log('Fetching all on-chain canvases...')
      
      // Query all canvas creation events
      const events = await client.queryEvents({
        query: {
          MoveEventType: `${import.meta.env.VITE_PACKAGE_ID}::events::CanvasCreatedEvent`
        },
        limit: 100,
        order: 'descending' // Newest first
      })

      console.log('Found canvas creation events:', events.data.length)

      const onChainCanvases: Canvas[] = []

      // Process each event to get canvas data
      for (const event of events.data) {
        if (event.parsedJson) {
          const parsedEvent = event.parsedJson as any
          const canvasId = parsedEvent.canvas_id
          
          try {
            console.log('Fetching canvas:', canvasId)
            
            // Get the actual canvas object
            const canvasObject = await client.getObject({
              id: canvasId,
              options: {
                showContent: true,
                showType: true,
              }
            })

            if (canvasObject.data?.content && 'fields' in canvasObject.data.content) {
              const fields = canvasObject.data.content.fields as any
              
              console.log('Canvas data:', fields)
              
              // Parse canvas data
              const pixelCount = parseInt(fields.pixel_count || '0')
              const progress = Math.round((pixelCount / TOTAL_PIXELS) * 100)
              const isCompleted = fields.is_completed || false
              
              // Determine status
              let status: 'active' | 'completed' | 'auctioning' = 'active'
              if (isCompleted) {
                status = fields.auction ? 'auctioning' : 'completed'
              }

              // Get time info
              let timeLeft = 'Active'
              if (isCompleted) {
                if (status === 'auctioning' && fields.auction) {
                  const endTime = parseInt(fields.auction.fields?.end_time || '0')
                  timeLeft = getTimeRemaining(endTime)
                } else {
                  timeLeft = 'Completed'
                }
              }

              // Generate preview colors from pixel data
              const colors = fields.colors || []
              const previewColors = []
              for (let i = 0; i < TOTAL_PIXELS; i++) {
                const colorValue = colors[i] || 0
                previewColors.push(colorValue === 0 ? '#374151' : numberToColor(colorValue))
              }

              // Get highest bid if auction exists
              let highestBid
              if (fields.auction && fields.auction.fields?.highest_bid) {
                const bidAmount = parseInt(fields.auction.fields.highest_bid) / 1_000_000_000
                highestBid = `${bidAmount.toFixed(2)} SUI`
              }

              // Get contributors count
              let contributorsCount = 0
              if (fields.contributors && fields.contributors.fields) {
                contributorsCount = parseInt(fields.contributors.fields.size || '0')
              }

              onChainCanvases.push({
                id: canvasId,
                title: fields.title || 'Untitled Canvas',
                creator: formatAddress(fields.proposer || ''),
                progress,
                contributors: contributorsCount,
                timeLeft,
                status,
                previewColors,
                highestBid,
                creationTime: parseInt(event.timestampMs || '0')
              })
            }
          } catch (error) {
            console.error('Error fetching canvas object:', canvasId, error)
          }
        }
      }

      console.log('Loaded on-chain canvases:', onChainCanvases.length)
      
      if (onChainCanvases.length === 0) {
        setError('No canvases found on-chain')
      }
      
      setCanvases(onChainCanvases)
    } catch (error) {
      console.error('Error fetching canvases:', error)
      setError('Failed to fetch canvases from blockchain')
      setCanvases([])
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchCanvases()
    
    // Refresh every 30 seconds to catch new canvases
    const interval = setInterval(fetchCanvases, 30000)
    return () => clearInterval(interval)
  }, [client])

  const filteredCanvases = canvases.filter(canvas => {
    if (filter === 'all') return true
    return canvas.status === filter
  })

  // Sort canvases
  const sortedCanvases = [...filteredCanvases].sort((a, b) => {
    switch (sortBy) {
      case 'newest':
        return (b.creationTime || 0) - (a.creationTime || 0)
      case 'progress':
        return b.progress - a.progress
      case 'contributors':
        return b.contributors - a.contributors
      case 'ending':
        // Sort by time left (active canvases first)
        if (a.status === 'active' && b.status !== 'active') return -1
        if (b.status === 'active' && a.status !== 'active') return 1
        return a.timeLeft.localeCompare(b.timeLeft)
      default:
        return 0
    }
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

            <button
              onClick={fetchCanvases}
              disabled={loading}
              className="bg-sui-light-blue hover:bg-sui-purple text-white px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200 disabled:opacity-50"
            >
              {loading ? 'Refreshing...' : 'Refresh'}
            </button>
          </div>
        </div>

        {/* Loading State */}
        {loading && (
          <div className="text-center py-8">
            <div className="flex items-center justify-center gap-2 text-gray-400">
              <div className="w-5 h-5 border-2 border-gray-400 border-t-sui-light-blue rounded-full animate-spin"></div>
              Loading canvases from blockchain...
            </div>
          </div>
        )}

        {/* Error State */}
        {error && !loading && (
          <div className="text-center py-8">
            <div className="bg-red-500/10 border border-red-500/20 rounded-lg p-4 mb-4">
              <p className="text-red-400">{error}</p>
              <button
                onClick={fetchCanvases}
                className="mt-2 bg-red-500 hover:bg-red-600 text-white px-4 py-2 rounded-lg text-sm"
              >
                Try Again
              </button>
            </div>
          </div>
        )}

        {/* Canvas Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {sortedCanvases.map((canvas) => (
            <Link
              key={canvas.id}
              to={`/canvas/${canvas.id}`}
              className="bg-gray-900/50 border border-gray-700 rounded-lg overflow-hidden hover:border-sui-light-blue/50 transition-all duration-200 group cursor-pointer block"
            >
              {/* Preview */}
              <div className="relative">
                <div className="grid grid-cols-5 grid-rows-5 h-48 bg-gray-800">
                  {Array(TOTAL_PIXELS).fill(null).map((_, index) => (
                    <div
                      key={index}
                      className="border border-gray-700/30"
                      style={{
                        backgroundColor: canvas.previewColors[index] || '#374151'
                      }}
                    />
                  ))}
                </div>
                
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
        {!loading && sortedCanvases.length === 0 && (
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