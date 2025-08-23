import { useParams } from 'react-router-dom'
import { useState, useRef, useEffect } from 'react'
import { useCurrentAccount, useSignAndExecuteTransaction, useSuiClient } from '@mysten/dapp-kit'
import { Transaction } from '@mysten/sui/transactions'
import { toast } from 'react-hot-toast'
import CanvasGrid from '@/components/CanvasGrid'

export default function CanvasPage() {
  const { canvasId } = useParams<{ canvasId: string }>()
  const account = useCurrentAccount()
  const { mutate: signAndExecute } = useSignAndExecuteTransaction()
  
  const [selectedColor, setSelectedColor] = useState('#ff0000')
  const [isPainting, setIsPainting] = useState(false)
// Remove batch selection - using only selectedPixel now
  const [selectedPixel, setSelectedPixel] = useState<{x: number, y: number} | null>(null)
  const [canPaint, setCanPaint] = useState(true)
  const [cooldownEnd, setCooldownEnd] = useState<number | null>(null)
  const canvasGridRef = useRef<{ fetchCanvasData: () => void }>(null)
  const client = useSuiClient()

  const colors = [
    '#000000', '#ffffff', '#ff0000', '#00ff00', '#0000ff', '#ffff00',
    '#ff00ff', '#00ffff', '#ff8000', '#8000ff', '#008000', '#800000',
    '#808080', '#ffc0cb', '#a52a2a', '#ffa500', '#800080', '#008080'
  ]

  const handlePixelClick = (x: number, y: number) => {
    // Check if clicking the same pixel - toggle selection
    if (selectedPixel?.x === x && selectedPixel?.y === y) {
      setSelectedPixel(null)
      toast.success(`Pixel (${x}, ${y}) deselected.`)
    } else {
      // Select new pixel
      setSelectedPixel({ x, y })
      toast.success(`Pixel (${x}, ${y}) selected. Click "Paint Pixel" to confirm.`)
    }
  }

  const checkCooldown = async () => {
    if (!account || !canvasId || !client) return
    
    try {
      const canvasObject = await client.getObject({
        id: canvasId,
        options: { showContent: true }
      })
      
      if (canvasObject.data?.content && 'fields' in canvasObject.data.content) {
        const fields = canvasObject.data.content.fields as any
        
        // Check last paint time from table
        if (fields.last_paint_ms && fields.last_paint_ms.fields) {
          const paintEntries = fields.last_paint_ms.fields.contents || []
          const userEntry = paintEntries.find((entry: any) => entry.key === account.address)
          
          if (userEntry) {
            const lastPaintTime = parseInt(userEntry.value) || 0
            const cooldownDuration = 5 * 60 * 1000 // 5 minutes
            const now = Date.now()
            const cooldownEndTime = lastPaintTime + cooldownDuration
            
            if (now < cooldownEndTime) {
              setCanPaint(false)
              setCooldownEnd(cooldownEndTime)
            } else {
              setCanPaint(true)
              setCooldownEnd(null)
            }
          }
        }
      }
    } catch (error) {
      console.error('Failed to check cooldown:', error)
    }
  }

  useEffect(() => {
    checkCooldown()
    const interval = setInterval(checkCooldown, 10000) // Check every 10 seconds
    return () => clearInterval(interval)
  }, [account, canvasId, client])

  const handlePaintPixel = async () => {
    if (!account || !canvasId || !selectedPixel) {
      toast.error('Please connect your wallet and select a pixel')
      return
    }
    
    if (!canPaint) {
      const remainingTime = cooldownEnd ? Math.max(0, cooldownEnd - Date.now()) : 0
      const minutes = Math.floor(remainingTime / 60000)
      const seconds = Math.floor((remainingTime % 60000) / 1000)
      toast.error(`Please wait ${minutes}:${seconds.toString().padStart(2, '0')} before painting again`)
      return
    }

    setIsPainting(true)

    try {
      const tx = new Transaction()
      
      // Convert hex color to number for the selected pixel
      const colorNum = parseInt(selectedColor.replace('#', ''), 16)
      
      tx.moveCall({
        target: `${import.meta.env.VITE_PACKAGE_ID}::canvas::paint_pixel`,
        arguments: [
          tx.object(canvasId),
          tx.pure.u8(selectedPixel.x),
          tx.pure.u8(selectedPixel.y),
          tx.pure.u32(colorNum),
          tx.object('0x6'), // Clock object
        ],
      })

      signAndExecute(
        {
          transaction: tx,
        },
        {
          onSuccess: (result: any) => {
            console.log('Pixel painted successfully:', result)
            toast.success('Pixel painted successfully!')
            setSelectedPixel(null) // 선택 해제
            // Refresh canvas data
            if (canvasGridRef.current) {
              canvasGridRef.current.fetchCanvasData()
            }
            // Update cooldown
            checkCooldown()
          },
          onError: (error: any) => {
            console.error('Error painting pixel:', error)
            toast.error('Failed to paint pixel')
          },
        }
      )
    } catch (error) {
      console.error('Error:', error)
      toast.error('Failed to paint pixel')
    } finally {
      setIsPainting(false)
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-sui-bg via-gray-900 to-sui-bg">
      <div className="container mx-auto px-6 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-white mb-2">Canvas #{canvasId?.slice(-8)}</h1>
          <p className="text-gray-400">Click on empty pixels to paint them with your selected color</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
          {/* Canvas */}
          <div className="lg:col-span-3">
            <div className="glass-panel p-6 rounded-2xl">
              <CanvasGrid 
                ref={canvasGridRef}
                canvasId={canvasId}
                onPixelClick={handlePixelClick}
                isPainting={isPainting}
                selectedColor={selectedColor}
                selectedPixel={selectedPixel}
              />
            </div>
          </div>

          {/* Controls Sidebar */}
          <div className="space-y-6">
            {/* Color Palette */}
            <div className="glass-panel p-6 rounded-2xl">
              <h3 className="text-white font-bold mb-4">Color Palette</h3>
              <div className="grid grid-cols-6 gap-2">
                {colors.map((color) => (
                  <button
                    key={color}
                    onClick={() => setSelectedColor(color)}
                    className={`w-8 h-8 rounded border-2 transition-all ${
                      selectedColor === color 
                        ? 'border-white scale-110' 
                        : 'border-gray-600 hover:border-gray-400'
                    }`}
                    style={{ backgroundColor: color }}
                  />
                ))}
              </div>
              <div className="mt-4">
                <label className="block text-sm text-gray-400 mb-2">Custom Color</label>
                <input
                  type="color"
                  value={selectedColor}
                  onChange={(e) => setSelectedColor(e.target.value)}
                  className="w-full h-10 rounded border border-gray-600 bg-transparent cursor-pointer"
                />
              </div>
            </div>


            {/* Selected Pixel Info */}
            <div className="glass-panel p-6 rounded-2xl">
              <h3 className="text-white font-bold mb-4">Current Selection</h3>
              {selectedPixel ? (
                <div className="space-y-3">
                  <div className="text-sm">
                    <span className="text-gray-400">Position:</span>
                    <span className="text-white ml-2 font-mono">
                      ({selectedPixel.x}, {selectedPixel.y})
                    </span>
                  </div>
                  <div className="text-sm">
                    <span className="text-gray-400">Color:</span>
                    <div className="flex items-center gap-2 mt-1">
                      <div 
                        className="w-6 h-6 rounded border border-gray-600"
                        style={{ backgroundColor: selectedColor }}
                      ></div>
                      <span className="text-white font-mono">{selectedColor}</span>
                    </div>
                  </div>
                  <button
                    onClick={handlePaintPixel}
                    disabled={isPainting || !account || !selectedPixel || !canPaint}
                    className="w-full btn-primary py-3 font-medium disabled:opacity-50 disabled:cursor-not-allowed mt-4"
                  >
                    {isPainting ? (
                      <div className="flex items-center justify-center gap-3">
                        <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                        Painting...
                      </div>
                    ) : !canPaint && cooldownEnd ? (
                      `Cooldown: ${Math.floor(Math.max(0, cooldownEnd - Date.now()) / 60000)}:${Math.floor((Math.max(0, cooldownEnd - Date.now()) % 60000) / 1000).toString().padStart(2, '0')}`
                    ) : (
                      'Paint Pixel'
                    )}
                  </button>
                </div>
              ) : (
                <div className="text-center text-gray-400">
                  <p>Click on a pixel in the canvas to select it</p>
                  <p className="text-xs mt-1">Click again to deselect</p>
                </div>
              )}
            </div>

            {/* Canvas Info */}
            <div className="glass-panel p-6 rounded-2xl">
              <h3 className="text-white font-bold mb-4">Canvas Info</h3>
              <div className="space-y-3 text-sm">
                <div>
                  <span className="text-gray-400">Status:</span>
                  <span className="text-green-400 ml-2">In Progress</span>
                </div>
                <div>
                  <span className="text-gray-400">Progress:</span>
                  <span className="text-white ml-2">1/64 pixels</span>
                </div>
                <div>
                  <span className="text-gray-400">Contributors:</span>
                  <span className="text-white ml-2">1</span>
                </div>
                <div>
                  <span className="text-gray-400">Your Contribution:</span>
                  <span className="text-white ml-2">1 pixel</span>
                </div>
              </div>
            </div>

            {/* Rules */}
            <div className="glass-panel p-6 rounded-2xl">
              <h3 className="text-white font-bold mb-4">Rules</h3>
              <ul className="space-y-2 text-sm text-gray-400">
                <li>• Only paint empty pixels</li>
                <li>• 5-minute cooldown between paints</li>
                <li>• Canvas completes at 576 pixels</li>
                <li>• Completed canvas goes to auction</li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}