import { useState } from 'react'
import { useCurrentAccount, useSignAndExecuteTransaction } from '@mysten/dapp-kit'
import { Transaction } from '@mysten/sui/transactions'
import { toast } from 'react-hot-toast'

export default function AuctionPage() {
  const account = useCurrentAccount()
  const { mutate: signAndExecute } = useSignAndExecuteTransaction()
  
  const [bidAmount, setBidAmount] = useState('')
  const [isBidding, setIsBidding] = useState(false)

  // Mock auction data - replace with real data
  const auctionData = {
    canvasId: '0xc86e49b5577fb87dea5f99a69faa3f634cf474c4618cd674c46537e272aeeecd',
    title: 'Test Canvas',
    currentBid: '1.5',
    highestBidder: '0x1234...5678',
    timeLeft: '2h 15m',
    endTime: new Date(Date.now() + 2 * 60 * 60 * 1000 + 15 * 60 * 1000),
  }

  const handlePlaceBid = async () => {
    if (!account) {
      toast.error('Please connect your wallet')
      return
    }

    if (!bidAmount || parseFloat(bidAmount) <= parseFloat(auctionData.currentBid)) {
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
          tx.object(auctionData.canvasId),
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

  return (
    <div className="min-h-screen bg-gradient-to-b from-sui-bg via-gray-900 to-sui-bg">
      <div className="container mx-auto px-6 py-16">
        <div className="max-w-4xl mx-auto">
          <div className="text-center mb-12">
            <h1 className="text-4xl font-bold text-white mb-4">Canvas Auction</h1>
            <p className="text-gray-400 text-lg">
              Bid on completed collaborative artworks
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {/* Canvas Preview */}
            <div className="glass-panel p-6 rounded-2xl">
              <h3 className="text-white font-bold mb-4">{auctionData.title}</h3>
              <div className="aspect-square bg-gray-800 rounded-lg mb-4 flex items-center justify-center">
                <span className="text-gray-500">Canvas Preview</span>
              </div>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-gray-400">Contributors:</span>
                  <span className="text-white">12</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-400">Completion Date:</span>
                  <span className="text-white">Dec 18, 2024</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-400">Total Pixels:</span>
                  <span className="text-white">576</span>
                </div>
              </div>
            </div>

            {/* Auction Details */}
            <div className="space-y-6">
              <div className="glass-panel p-6 rounded-2xl">
                <h3 className="text-white font-bold mb-4">Current Auction</h3>
                <div className="space-y-4">
                  <div>
                    <span className="text-gray-400">Current Bid</span>
                    <div className="text-3xl font-bold text-white">
                      {auctionData.currentBid} SUI
                    </div>
                    <div className="text-sm text-gray-400">
                      by {auctionData.highestBidder}
                    </div>
                  </div>
                  
                  <div>
                    <span className="text-gray-400">Time Remaining</span>
                    <div className="text-xl font-bold text-red-400">
                      {auctionData.timeLeft}
                    </div>
                  </div>
                </div>
              </div>

              {/* Bid Form */}
              <div className="glass-panel p-6 rounded-2xl">
                <h3 className="text-white font-bold mb-4">Place Your Bid</h3>
                <div className="space-y-4">
                  <div>
                    <label className="block text-white font-medium mb-2">
                      Bid Amount (SUI)
                    </label>
                    <input
                      type="number"
                      value={bidAmount}
                      onChange={(e) => setBidAmount(e.target.value)}
                      placeholder={`Minimum: ${parseFloat(auctionData.currentBid) + 0.1}`}
                      step="0.1"
                      min={parseFloat(auctionData.currentBid) + 0.1}
                      className="w-full px-4 py-3 bg-gray-800/50 border border-gray-600 rounded-lg text-white placeholder-gray-400 focus:border-sui-light-blue focus:outline-none focus:ring-2 focus:ring-sui-light-blue/20"
                    />
                  </div>

                  {!account ? (
                    <p className="text-gray-400 text-center">Connect your wallet to place a bid</p>
                  ) : (
                    <button
                      onClick={handlePlaceBid}
                      disabled={isBidding || !bidAmount || parseFloat(bidAmount) <= parseFloat(auctionData.currentBid)}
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
              </div>

              {/* Auction Rules */}
              <div className="glass-panel p-6 rounded-2xl">
                <h3 className="text-white font-bold mb-4">Auction Rules</h3>
                <ul className="space-y-2 text-sm text-gray-400">
                  <li>• Each bid must be higher than the current bid</li>
                  <li>• Auction extends by 10 minutes if bid is placed in last 10 minutes</li>
                  <li>• Winner receives the NFT of the canvas</li>
                  <li>• 90% of proceeds go to contributors</li>
                  <li>• 10% goes to canvas proposer</li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}