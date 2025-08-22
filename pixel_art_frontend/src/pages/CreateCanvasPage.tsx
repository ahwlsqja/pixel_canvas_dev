import { useState } from 'react'
import { useCurrentAccount, useSignAndExecuteTransaction } from '@mysten/dapp-kit'
import { Transaction } from '@mysten/sui/transactions'
import { toast } from 'react-hot-toast'

export default function CreateCanvasPage() {
  const account = useCurrentAccount()
  const { mutate: signAndExecute } = useSignAndExecuteTransaction()
  
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [isCreating, setIsCreating] = useState(false)

  const handleCreateCanvas = async () => {
    if (!account) {
      toast.error('Please connect your wallet first')
      return
    }

    if (!title.trim() || !description.trim()) {
      toast.error('Please fill in all fields')
      return
    }

    setIsCreating(true)

    try {
      const tx = new Transaction()
      
      tx.moveCall({
        target: `${import.meta.env.VITE_PACKAGE_ID}::canvas::create_and_share_canvas`,
        arguments: [
          tx.pure.string(title),
          tx.pure.string(description),
          tx.pure.address(account.address),
          tx.object('0x6'), // Clock object
        ],
      })

      signAndExecute(
        {
          transaction: tx,
        },
        {
          onSuccess: (result: any) => {
            console.log('Canvas created successfully:', result)
            toast.success('Canvas created successfully!')
            setTitle('')
            setDescription('')
          },
          onError: (error: any) => {
            console.error('Error creating canvas:', error)
            toast.error('Failed to create canvas')
          },
        }
      )
    } catch (error) {
      console.error('Error:', error)
      toast.error('Failed to create canvas')
    } finally {
      setIsCreating(false)
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-sui-bg via-gray-900 to-sui-bg">
      <div className="container mx-auto px-6 py-16">
        <div className="max-w-2xl mx-auto">
          <div className="text-center mb-12">
            <h1 className="text-4xl font-bold text-white mb-4">Create New Canvas</h1>
            <p className="text-gray-400 text-lg">
              Start a collaborative pixel art project that others can contribute to
            </p>
          </div>

          <div className="glass-panel p-8 rounded-2xl">
            <div className="space-y-6">
              <div>
                <label className="block text-white font-medium mb-2">
                  Canvas Title
                </label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Enter a creative title for your canvas"
                  className="w-full px-4 py-3 bg-gray-800/50 border border-gray-600 rounded-lg text-white placeholder-gray-400 focus:border-sui-light-blue focus:outline-none focus:ring-2 focus:ring-sui-light-blue/20"
                  maxLength={50}
                />
                <div className="text-right text-sm text-gray-500 mt-1">
                  {title.length}/50
                </div>
              </div>

              <div>
                <label className="block text-white font-medium mb-2">
                  Description
                </label>
                <textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Describe your vision for this collaborative artwork"
                  rows={4}
                  className="w-full px-4 py-3 bg-gray-800/50 border border-gray-600 rounded-lg text-white placeholder-gray-400 focus:border-sui-light-blue focus:outline-none focus:ring-2 focus:ring-sui-light-blue/20 resize-none"
                  maxLength={200}
                />
                <div className="text-right text-sm text-gray-500 mt-1">
                  {description.length}/200
                </div>
              </div>

              <div className="bg-sui-dark/20 border border-sui-light-blue/20 rounded-lg p-4">
                <h3 className="text-white font-medium mb-2">Canvas Details</h3>
                <ul className="space-y-1 text-sm text-gray-400">
                  <li>• Canvas size: 24x24 pixels (576 total pixels)</li>
                  <li>• Contributors can paint one pixel every 5 minutes</li>
                  <li>• Once completed, the canvas goes to auction</li>
                  <li>• Auction proceeds are shared among contributors</li>
                </ul>
              </div>

              {!account ? (
                <div className="text-center">
                  <p className="text-gray-400 mb-4">Connect your wallet to create a canvas</p>
                </div>
              ) : (
                <button
                  onClick={handleCreateCanvas}
                  disabled={isCreating || !title.trim() || !description.trim()}
                  className="w-full btn-primary py-4 text-lg font-medium disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {isCreating ? (
                    <div className="flex items-center justify-center gap-3">
                      <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                      Creating Canvas...
                    </div>
                  ) : (
                    'Create Canvas'
                  )}
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}