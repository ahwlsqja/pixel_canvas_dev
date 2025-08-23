import { useState, useEffect } from 'react'
import { useCurrentAccount, useSignAndExecuteTransaction, useSuiClient } from '@mysten/dapp-kit'
import { Transaction } from '@mysten/sui/transactions'
import { toast } from 'react-hot-toast'
import { formatAddress, numberToColor, getTimeRemaining, TOTAL_PIXELS, settleAuctionTransaction } from '@/utils/sui'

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
  endTime?: number
  canSettle?: boolean
  canClaim?: boolean
  auctionWinner?: string
  isTransferred?: boolean
}

export default function AuctionPage() {
  const account = useCurrentAccount()
  const { mutate: signAndExecute } = useSignAndExecuteTransaction()
  const client = useSuiClient()
  
  const [bidAmount, setBidAmount] = useState('')
  const [isBidding, setIsBidding] = useState(false)
  const [selectedCanvas, setSelectedCanvas] = useState<Canvas | null>(null)
  const [showBiddingModal, setShowBiddingModal] = useState(false)
  const [canvases, setCanvases] = useState<Canvas[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [isSettling, setIsSettling] = useState<string | null>(null)
  const [isClaiming, setIsClaiming] = useState<string | null>(null)

  // Fetch completed canvases that are ready for auction
  const fetchCompletedCanvases = async () => {
    setLoading(true)
    setError(null)
    
    try {
      console.log('Fetching completed canvases for auction...')
      // Query all canvas creation events
      const events = await client.queryEvents({
        query: {
          MoveEventType: `${import.meta.env.VITE_PACKAGE_ID}::events::CanvasCreatedEvent`
        },
        limit: 100,
        order: 'descending'
      })

      const completedCanvases: Canvas[] = []

      // Process each event to get canvas data
      for (const event of events.data) {
        if (event.parsedJson) {
          const parsedEvent = event.parsedJson as any
          const canvasId = parsedEvent.canvas_id
          
          try {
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
              const packageId = canvasObject.data.type?.split('::')[0]
              const isNewPackage = packageId === import.meta.env.VITE_PACKAGE_ID
              
              // Only include completed canvases
              const isCompleted = fields.is_completed || false
              if (!isCompleted) continue
              
              // Parse canvas data
              const pixelCount = parseInt(fields.pixel_count || '0')
              const progress = Math.round((pixelCount / TOTAL_PIXELS) * 100)
              
              // Initialize status variables
              let status: 'active' | 'completed' | 'auctioning' | 'ended' | 'settled' | 'transferred' = 'completed'
              let endTime = 0
              let canSettle = false
              let canClaim = false
              let auctionWinner = null
              let isTransferred = false

              // Handle new package vs old package logic
              if (isNewPackage) {
                // New package: has is_transferred and auction_winner fields
                isTransferred = fields.is_transferred || false
                
                // Parse auction winner (Option<address> field)
                if (fields.auction_winner && typeof fields.auction_winner === 'object') {
                  if ('vec' in fields.auction_winner && fields.auction_winner.vec.length > 0) {
                    auctionWinner = fields.auction_winner.vec[0]
                  }
                } else if (fields.auction_winner && typeof fields.auction_winner === 'string') {
                  auctionWinner = fields.auction_winner
                }

                // Determine status for new package
                if (fields.auction && fields.auction.fields) {
                  endTime = parseInt(fields.auction.fields.end_time || '0')
                  const now = Date.now()
                  
                  if (endTime > now) {
                    status = 'auctioning'
                  } else if (isTransferred) {
                    // Check if user is winner and can claim
                    if (account && auctionWinner === account.address) {
                      status = 'transferred'
                      canClaim = true
                    } else {
                      status = 'settled'  // Others see it as settled
                    }
                  } else {
                    status = 'ended'
                    canSettle = true
                  }
                } else if (isTransferred) {
                  // Canvas transferred but no active auction
                  status = 'settled'
                }
              } else {
                // Old package: check auction.is_settled field
                if (fields.auction && fields.auction.fields) {
                  endTime = parseInt(fields.auction.fields.end_time || '0')
                  const now = Date.now()
                  const isSettled = fields.auction.fields.is_settled || false
                  
                  if (endTime > now) {
                    status = 'auctioning'
                  } else if (isSettled) {
                    status = 'settled'  // Old package = NFT already issued
                    // Get winner from auction for display
                    if (fields.auction.fields.highest_bidder && typeof fields.auction.fields.highest_bidder === 'object') {
                      if ('vec' in fields.auction.fields.highest_bidder && fields.auction.fields.highest_bidder.vec.length > 0) {
                        auctionWinner = fields.auction.fields.highest_bidder.vec[0]
                      }
                    }
                  } else {
                    status = 'ended'
                    canSettle = true
                  }
                }
              }

              // Get time info based on status
              let timeLeft = 'Completed'
              if (status === 'auctioning') {
                timeLeft = getTimeRemaining(endTime)
              } else if (status === 'ended') {
                timeLeft = 'Ready to Settle'
              } else if (status === 'transferred') {
                timeLeft = 'Ready to Claim!'
              } else if (status === 'settled') {
                if (isNewPackage) {
                  timeLeft = 'Canvas Owned'
                } else {
                  timeLeft = 'NFT Issued'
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

              completedCanvases.push({
                id: canvasId,
                title: fields.title || 'Untitled Canvas',
                creator: formatAddress(fields.proposer || ''),
                progress,
                contributors: contributorsCount,
                timeLeft,
                status,
                previewColors,
                highestBid,
                creationTime: parseInt(event.timestampMs || '0'),
                endTime,
                canSettle,
                canClaim,
                auctionWinner,
                isTransferred
              })
            }
          } catch (error) {
            console.error('Error fetching canvas object:', canvasId, error)
          }
        }
      }

      console.log('Loaded completed canvases:', completedCanvases.length)
      
      if (completedCanvases.length === 0) {
        setError('No completed canvases found for auction')
      }
      
      setCanvases(completedCanvases)
    } catch (error) {
      console.error('Error fetching completed canvases:', error)
      setError('Failed to fetch completed canvases from blockchain')
      setCanvases([])
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchCompletedCanvases()
    
    // Refresh every 30 seconds
    const interval = setInterval(fetchCompletedCanvases, 30000)
    return () => clearInterval(interval)
  }, [client])

  const handlePlaceBid = async () => {
    if (!account || !selectedCanvas) {
      toast.error('Please connect your wallet')
      return
    }

    const currentBid = selectedCanvas.highestBid ? parseFloat(selectedCanvas.highestBid.replace(' SUI', '')) : 0

    if (!bidAmount || parseFloat(bidAmount) <= currentBid) {
      toast.error('Bid must be higher than current bid')
      return
    }

    setIsBidding(true)

    try {
      const tx = new Transaction()
      const bidAmountMist = Math.floor(parseFloat(bidAmount) * 1000000000) // Convert SUI to MIST
      
      const [coin] = tx.splitCoins(tx.gas, [tx.pure.u64(bidAmountMist)])
      
      tx.moveCall({
        target: `${import.meta.env.VITE_PACKAGE_ID}::canvas::place_bid`,
        arguments: [
          tx.object(selectedCanvas.id),
          coin,
          tx.object('0x6'), // Clock object
        ],
      })

      signAndExecute(
        {
          transaction: tx,
        },
        {
          onSuccess: (result: any) => {
            console.log('Bid placed successfully:', result)
            toast.success('Bid placed successfully!')
            setBidAmount('')
            setShowBiddingModal(false)
            // Refresh the canvas list to show updated bid
            fetchCompletedCanvases()
          },
          onError: (error: any) => {
            console.error('Error placing bid:', error)
            toast.error('Failed to place bid')
          },
        }
      )
    } catch (error) {
      console.error('Error:', error)
      toast.error('Failed to place bid')
    } finally {
      setIsBidding(false)
    }
  }

  const handleBidClick = (canvas: Canvas) => {
    setSelectedCanvas(canvas)
    setShowBiddingModal(true)
    setBidAmount('')
  }

  const handleSettleAuction = async (canvas: Canvas) => {
    if (!account) {
      toast.error('Please connect your wallet')
      return
    }

    setIsSettling(canvas.id)

    try {
      const tx = settleAuctionTransaction(canvas.id)

      signAndExecute(
        {
          transaction: tx,
        },
        {
          onSuccess: (result: any) => {
            console.log('Auction settled successfully:', result)
            toast.success('Auction settled successfully!')
            // Refresh the canvas list to show updated status
            fetchCompletedCanvases()
          },
          onError: (error: any) => {
            console.error('Error settling auction:', error)
            toast.error('Failed to settle auction')
          },
        }
      )
    } catch (error) {
      console.error('Error:', error)
      toast.error('Failed to settle auction')
    } finally {
      setIsSettling(null)
    }
  }

  const handleClaimOwnership = async (canvas: Canvas) => {
    if (!account) {
      toast.error('Please connect your wallet')
      return
    }

    if (!canvas.canClaim) {
      toast.error('This canvas is not ready for claiming')
      return
    }

    if (!canvas.auctionWinner || canvas.auctionWinner !== account.address) {
      toast.error('You are not the auction winner')
      return
    }

    setIsClaiming(canvas.id)

    try {
      const tx = new Transaction()
      
      tx.moveCall({
        target: `${import.meta.env.VITE_PACKAGE_ID}::canvas::claim_canvas_ownership`,
        arguments: [
          tx.object(canvas.id),
          tx.object('0x6'), // Clock object
        ],
      })

      signAndExecute(
        {
          transaction: tx,
        },
        {
          onSuccess: (result: any) => {
            console.log('Canvas ownership claimed successfully:', result)
            toast.success('Canvas ownership claimed! You now own the canvas!')
            // Refresh the canvas list to show updated status
            fetchCompletedCanvases()
          },
          onError: (error: any) => {
            console.error('Error claiming canvas ownership:', error)
            toast.error('Failed to claim canvas ownership')
          },
        }
      )
    } catch (error) {
      console.error('Error:', error)
      toast.error('Failed to claim canvas ownership')
    } finally {
      setIsClaiming(null)
    }
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active': return 'text-sui-green'
      case 'completed': return 'text-gray-400'
      case 'auctioning': return 'text-sui-orange'
      case 'ended': return 'text-red-400'
      case 'settled': return 'text-green-400'
      case 'transferred': return 'text-purple-400'
      default: return 'text-gray-400'
    }
  }

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'active': return 'bg-sui-green/20 text-sui-green border-sui-green/30'
      case 'completed': return 'bg-gray-600/20 text-gray-400 border-gray-600/30'
      case 'auctioning': return 'bg-sui-orange/20 text-sui-orange border-sui-orange/30'
      case 'ended': return 'bg-red-500/20 text-red-400 border-red-500/30'
      case 'settled': return 'bg-green-500/20 text-green-400 border-green-500/30'
      case 'transferred': return 'bg-purple-500/20 text-purple-400 border-purple-500/30'
      default: return 'bg-gray-600/20 text-gray-400 border-gray-600/30'
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-sui-bg via-gray-900 to-sui-bg">
      <div className="container mx-auto px-6 py-16">
        <div className="text-center mb-12">
          <h1 className="text-4xl font-bold text-white mb-4">Canvas Auction</h1>
          <p className="text-gray-400 text-lg">
            Bid on completed collaborative artworks
          </p>
        </div>

        {/* Loading State */}
        {loading && (
          <div className="text-center py-8">
            <div className="flex items-center justify-center gap-2 text-gray-400">
              <div className="w-5 h-5 border-2 border-gray-400 border-t-sui-light-blue rounded-full animate-spin"></div>
              Loading completed canvases...
            </div>
          </div>
        )}

        {/* Error State */}
        {error && !loading && (
          <div className="text-center py-8">
            <div className="bg-red-500/10 border border-red-500/20 rounded-lg p-4 mb-4">
              <p className="text-red-400">{error}</p>
              <button
                onClick={fetchCompletedCanvases}
                className="mt-2 bg-red-500 hover:bg-red-600 text-white px-4 py-2 rounded-lg text-sm"
              >
                Try Again
              </button>
            </div>
          </div>
        )}

        {/* Canvas Grid */}
        <div className="max-w-7xl mx-auto">
          <div className="bg-gray-800/50 backdrop-blur-sm border border-gray-700 rounded-xl p-8">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {canvases.map((canvas) => (
                <div
                  key={canvas.id}
                  className="bg-gray-900/50 border border-gray-700 rounded-lg overflow-hidden hover:border-sui-light-blue/50 transition-all duration-200 group"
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
                    </div>

                    <div className="space-y-2 text-sm mb-4">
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
                      {canvas.status === 'auctioning' && (
                        <button 
                          onClick={() => handleBidClick(canvas)}
                          className="w-full bg-gradient-to-r from-sui-orange to-yellow-600 hover:from-yellow-600 hover:to-sui-orange text-white font-medium py-2 rounded-lg transition-all duration-200"
                        >
                          Place Bid
                        </button>
                      )}
                      {canvas.status === 'ended' && canvas.canSettle && (
                        <button 
                          onClick={() => handleSettleAuction(canvas)}
                          disabled={isSettling === canvas.id}
                          className="w-full bg-gradient-to-r from-red-500 to-red-600 hover:from-red-600 hover:to-red-700 text-white font-medium py-2 rounded-lg transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                          {isSettling === canvas.id ? (
                            <div className="flex items-center justify-center gap-2">
                              <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                              Settling...
                            </div>
                          ) : (
                            'Settle Auction'
                          )}
                        </button>
                      )}
                      {/* New Package: Canvas Ownership Transfer */}
                      {canvas.status === 'transferred' && canvas.canClaim && (
                        <button 
                          onClick={() => handleClaimOwnership(canvas)}
                          disabled={isClaiming === canvas.id}
                          className="w-full bg-gradient-to-r from-purple-500 to-purple-600 hover:from-purple-600 hover:to-purple-700 text-white font-medium py-2 rounded-lg transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                          {isClaiming === canvas.id ? (
                            <div className="flex items-center justify-center gap-2">
                              <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                              Claiming...
                            </div>
                          ) : (
                            'Claim Canvas Ownership'
                          )}
                        </button>
                      )}
                      
                      {/* Canvas Owned - only show to actual owner */}
                      {canvas.status === 'settled' && canvas.auctionWinner && account && canvas.auctionWinner === account.address && (
                        <button className="w-full border border-green-500 text-green-400 font-medium py-2 rounded-lg cursor-default">
                          ✅ You Own This Canvas
                        </button>
                      )}
                      
                      {/* Canvas Owned by others */}
                      {canvas.status === 'settled' && (!account || (canvas.auctionWinner && canvas.auctionWinner !== account.address)) && (
                        <button className="w-full border border-blue-500 text-blue-400 font-medium py-2 rounded-lg cursor-default">
                          {canvas.auctionWinner ? `Owned by ${formatAddress(canvas.auctionWinner)}` : 'Canvas Owned'}
                        </button>
                      )}
                      
                      {/* Fallback for completed status */}
                      {canvas.status === 'completed' && (
                        <button className="w-full border border-gray-600 hover:border-gray-400 text-gray-300 hover:text-white font-medium py-2 rounded-lg transition-all duration-200">
                          View Artwork
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Empty State */}
            {!loading && canvases.length === 0 && (
              <div className="text-center py-12">
                <div className="w-16 h-16 bg-gray-700 rounded-full flex items-center justify-center mx-auto mb-4">
                  <svg className="w-8 h-8 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 21a4 4 0 01-4-4V5a2 2 0 012-2h4a2 2 0 012 2v12a4 4 0 01-4 4zM21 5a2 2 0 00-2-2h-4a2 2 0 00-2 2v6a2 2 0 002 2h4a2 2 0 002-2V5z" />
                  </svg>
                </div>
                <h3 className="text-xl font-semibold text-gray-400 mb-2">No completed canvases found</h3>
                <p className="text-gray-500">No completed canvases available for auction</p>
              </div>
            )}
          </div>
        </div>

        {/* Bidding Modal */}
        {showBiddingModal && selectedCanvas && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
            <div className="bg-gray-900 border border-gray-700 rounded-2xl max-w-md w-full max-h-[90vh] overflow-y-auto">
              <div className="p-6">
                <div className="flex justify-between items-center mb-4">
                  <h3 className="text-xl font-bold text-white">Place Bid</h3>
                  <button
                    onClick={() => setShowBiddingModal(false)}
                    className="text-gray-400 hover:text-white"
                  >
                    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                </div>

                {/* Canvas Preview */}
                <div className="mb-6">
                  <div className="grid grid-cols-5 grid-rows-5 h-32 bg-gray-800 rounded-lg mb-3">
                    {Array(TOTAL_PIXELS).fill(null).map((_, index) => (
                      <div
                        key={index}
                        className="border border-gray-700/30"
                        style={{
                          backgroundColor: selectedCanvas.previewColors[index] || '#374151'
                        }}
                      />
                    ))}
                  </div>
                  <h4 className="text-white font-semibold">{selectedCanvas.title}</h4>
                </div>

                {/* Current Bid Info */}
                <div className="bg-gray-800/50 rounded-lg p-4 mb-6">
                  <div className="text-center">
                    <span className="text-gray-400 text-sm">Current Highest Bid</span>
                    <div className="text-2xl font-bold text-white">
                      {selectedCanvas.highestBid || '0 SUI'}
                    </div>
                    <div className="text-sm text-gray-400">
                      Time remaining: {selectedCanvas.timeLeft}
                    </div>
                  </div>
                </div>

                {/* Bid Form */}
                <div className="space-y-4">
                  <div>
                    <label className="block text-white font-medium mb-2">
                      Your Bid Amount (SUI)
                    </label>
                    <input
                      type="number"
                      value={bidAmount}
                      onChange={(e) => setBidAmount(e.target.value)}
                      placeholder={`Minimum: ${(selectedCanvas.highestBid ? parseFloat(selectedCanvas.highestBid.replace(' SUI', '')) : 0) + 0.1}`}
                      step="0.1"
                      min={(selectedCanvas.highestBid ? parseFloat(selectedCanvas.highestBid.replace(' SUI', '')) : 0) + 0.1}
                      className="w-full px-4 py-3 bg-gray-800/50 border border-gray-600 rounded-lg text-white placeholder-gray-400 focus:border-sui-light-blue focus:outline-none focus:ring-2 focus:ring-sui-light-blue/20"
                    />
                  </div>

                  {!account ? (
                    <p className="text-gray-400 text-center">Connect your wallet to place a bid</p>
                  ) : (
                    <button
                      onClick={handlePlaceBid}
                      disabled={isBidding || !bidAmount || parseFloat(bidAmount) <= (selectedCanvas.highestBid ? parseFloat(selectedCanvas.highestBid.replace(' SUI', '')) : 0)}
                      className="w-full btn-primary py-3 font-medium disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {isBidding ? (
                        <div className="flex items-center justify-center gap-3">
                          <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                          Placing Bid...
                        </div>
                      ) : (
                        'Place Bid'
                      )}
                    </button>
                  )}
                </div>

                {/* Auction Rules */}
                <div className="mt-6 pt-6 border-t border-gray-700">
                  <h4 className="text-white font-medium mb-3">Auction Rules</h4>
                  <ul className="space-y-1 text-sm text-gray-400">
                    <li>• Each bid must be higher than the current bid</li>
                    <li>• Winner gets ownership of the original Canvas</li>
                    <li>• 80% of proceeds go to pixel contributors</li>
                    <li>• 15% goes to canvas proposer</li>
                    <li>• 5% goes to platform</li>
                    <li>• Winner must claim ownership after auction ends</li>
                  </ul>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
