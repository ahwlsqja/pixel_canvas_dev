import { useState, useCallback, useEffect, forwardRef, useImperativeHandle } from 'react'
import { useCurrentAccount, useSuiClient } from '@mysten/dapp-kit'

interface Pixel {
  x: number
  y: number
  color: string
  painted: boolean
}

interface CanvasGridProps {
  canvasId?: string
  onPixelClick?: (x: number, y: number) => void
  isPainting?: boolean
  selectedColor?: string
  selectedPixel?: {x: number, y: number} | null
  readOnly?: boolean
}

const CANVAS_SIZE = 8
const PIXEL_COLORS = [
  '#FF0000', '#00FF00', '#0000FF', '#FFFF00', '#FF00FF', '#00FFFF',
  '#FFA500', '#800080', '#FFC0CB', '#A52A2A', '#808080', '#000000',
  '#FFFFFF', '#FF6347', '#32CD32', '#1E90FF', '#FFD700', '#DC143C'
]

const CanvasGrid = forwardRef<{ fetchCanvasData: () => void }, CanvasGridProps>(function CanvasGrid({ 
  canvasId,
  onPixelClick, 
  selectedColor: propSelectedColor, 
  selectedPixel,
  readOnly = false 
}, ref) {
  const account = useCurrentAccount()
  const client = useSuiClient()
  const [canvas, setCanvas] = useState<Pixel[][]>(() => {
    // Initialize 5x5 grid
    return Array(CANVAS_SIZE).fill(null).map((_, y) =>
      Array(CANVAS_SIZE).fill(null).map((_, x) => ({
        x,
        y,
        color: '#374151',
        painted: false
      }))
    )
  })
  const [, setLoading] = useState(false)
  const [selectedColor, setSelectedColor] = useState(propSelectedColor || PIXEL_COLORS[0])
  const [isDrawing, setIsDrawing] = useState(false)
  const [completionProgress, setCompletionProgress] = useState(0)

  // Use prop color if provided
  const currentColor = propSelectedColor || selectedColor

  // Fetch canvas data from blockchain
  const fetchCanvasData = useCallback(async () => {
    if (!canvasId || !client) return
    
    setLoading(true)
    try {
      // Get canvas object from Sui
      const canvasObject = await client.getObject({
        id: canvasId,
        options: { showContent: true }
      })
      
      if (canvasObject.data?.content && 'fields' in canvasObject.data.content) {
        const fields = canvasObject.data.content.fields as any
        
        // Parse colors array if available
        if (fields.colors) {
          const colors = Array.isArray(fields.colors) ? fields.colors : []
          const newCanvas = Array(CANVAS_SIZE).fill(null).map((_, y) =>
            Array(CANVAS_SIZE).fill(null).map((_, x) => {
              const index = y * CANVAS_SIZE + x
              const colorValue = colors[index] || 0
              const painted = colorValue !== 0
              
              return {
                x,
                y,
                color: painted ? `#${colorValue.toString(16).padStart(6, '0')}` : '#374151',
                painted
              }
            })
          )
          setCanvas(newCanvas)
          
          // Calculate progress
          const totalPainted = colors.filter((color: number) => color !== 0).length
          setCompletionProgress((totalPainted / (CANVAS_SIZE * CANVAS_SIZE)) * 100)
        }
      }
    } catch (error) {
      console.error('Failed to fetch canvas data:', error)
    } finally {
      setLoading(false)
    }
  }, [canvasId, client])

  // Expose fetchCanvasData to parent via ref
  useImperativeHandle(ref, () => ({
    fetchCanvasData
  }), [fetchCanvasData])

  // Fetch canvas data on mount and when canvasId changes
  useEffect(() => {
    fetchCanvasData()
  }, [fetchCanvasData])

  const paintPixel = useCallback((x: number, y: number) => {
    if (readOnly) return
    
    if (onPixelClick) {
      onPixelClick(x, y)
      return
    }

    if (!account) {
      alert('Please connect your wallet to start painting!')
      return
    }

    setCanvas(prev => {
      const newCanvas = prev.map(row => [...row])
      if (!newCanvas[y][x].painted) {
        newCanvas[y][x] = {
          ...newCanvas[y][x],
          color: currentColor,
          painted: true
        }
        
        // Calculate completion progress
        const totalPainted = newCanvas.flat().filter(pixel => pixel.painted).length
        const progress = (totalPainted / (CANVAS_SIZE * CANVAS_SIZE)) * 100
        setCompletionProgress(progress)
      }
      return newCanvas
    })
  }, [account, currentColor, onPixelClick, readOnly])

  const handleMouseDown = (x: number, y: number) => {
    if (readOnly) return
    setIsDrawing(true)
    paintPixel(x, y)
  }

  const handleMouseEnter = (x: number, y: number) => {
    if (isDrawing && !readOnly) {
      paintPixel(x, y)
    }
  }

  const handleMouseUp = () => {
    setIsDrawing(false)
  }

  return (
    <div className="max-w-6xl mx-auto">
      <div className="bg-gray-800/50 backdrop-blur-sm border border-gray-700 rounded-xl p-8">
        <div className="flex flex-col lg:flex-row gap-8">
          {/* Canvas */}
          <div className="flex-1">
            <div className="mb-6">
              <h2 className="text-2xl font-bold text-white mb-2">Collaborative Canvas</h2>
              <div className="flex items-center gap-4">
                <div className="bg-gray-700/50 rounded-lg px-4 py-2">
                  <span className="text-sm text-gray-300">Progress: </span>
                  <span className="text-sui-light-blue font-semibold">{completionProgress.toFixed(1)}%</span>
                </div>
                <div className="bg-gray-700/50 rounded-lg px-4 py-2">
                  <span className="text-sm text-gray-300">Size: </span>
                  <span className="text-sui-green font-semibold">{CANVAS_SIZE}×{CANVAS_SIZE}</span>
                </div>
              </div>
            </div>

            <div 
              className="pixel-grid bg-gray-900 border-2 border-gray-600 rounded-lg p-4 select-none"
              onMouseUp={handleMouseUp}
              onMouseLeave={handleMouseUp}
            >
              {canvas.map((row, y) =>
                row.map((pixel, x) => (
                  <div
                    key={`${x}-${y}`}
                    className={`pixel ${
                      pixel.painted ? 'painted' : ''
                    } ${
                      selectedPixel?.x === x && selectedPixel?.y === y 
                        ? 'selected' 
                        : ''
                    } ${
                      selectedPixel?.x === x && selectedPixel?.y === y && !pixel.painted
                        ? 'preview'
                        : ''
                    }`}
                    style={{ 
                      backgroundColor: selectedPixel?.x === x && selectedPixel?.y === y && !pixel.painted
                        ? currentColor
                        : pixel.color,
                      opacity: selectedPixel?.x === x && selectedPixel?.y === y && !pixel.painted ? 0.8 : 1
                    }}
                    onMouseDown={() => handleMouseDown(x, y)}
                    onMouseEnter={() => handleMouseEnter(x, y)}
                  />
                ))
              )}
            </div>

            {/* Progress Bar */}
            <div className="mt-4">
              <div className="bg-gray-700 rounded-full h-2 overflow-hidden">
                <div 
                  className="bg-gradient-to-r from-sui-light-blue to-sui-purple h-full transition-all duration-500"
                  style={{ width: `${completionProgress}%` }}
                />
              </div>
            </div>
          </div>

          {/* Controls */}
          {!onPixelClick && (
            <div className="lg:w-80">
              <div className="bg-gray-900/50 border border-gray-700 rounded-lg p-6">
                <h3 className="text-lg font-semibold text-white mb-4">Paint Tools</h3>
                
                {/* Color Palette */}
                <div className="mb-6">
                  <label className="block text-sm text-gray-300 mb-3">Choose Color</label>
                  <div className="grid grid-cols-6 gap-2">
                    {PIXEL_COLORS.map((color) => (
                      <button
                        key={color}
                        className={`w-8 h-8 rounded-md border-2 transition-all duration-200 ${
                          selectedColor === color 
                            ? 'border-white shadow-lg scale-110' 
                            : 'border-gray-600 hover:border-gray-400'
                        }`}
                        style={{ backgroundColor: color }}
                        onClick={() => setSelectedColor(color)}
                      />
                    ))}
                  </div>
                </div>

              {/* Canvas Info */}
              <div className="mb-6 space-y-3">
                <div className="flex justify-between text-sm">
                  <span className="text-gray-400">Canvas ID:</span>
                  <span className="text-white font-mono">#001</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-gray-400">Creator:</span>
                  <span className="text-white font-mono">0x1234...5678</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-gray-400">Contributors:</span>
                  <span className="text-sui-green">42 artists</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-gray-400">Time Left:</span>
                  <span className="text-sui-orange">23h 45m</span>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="space-y-3">
                {completionProgress >= 100 ? (
                  <button className="w-full bg-gradient-to-r from-sui-green to-emerald-600 hover:from-emerald-600 hover:to-sui-green text-white font-semibold py-3 rounded-lg transition-all duration-200">
                    Start Auction
                  </button>
                ) : (
                  <button className="w-full bg-gradient-to-r from-sui-light-blue to-sui-purple hover:from-sui-purple hover:to-sui-light-blue text-white font-semibold py-3 rounded-lg transition-all duration-200">
                    Paint Pixel (0.01 SUI)
                  </button>
                )}
                
                <button className="w-full border border-gray-600 hover:border-gray-400 text-gray-300 hover:text-white font-semibold py-3 rounded-lg transition-all duration-200">
                  Save Progress
                </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
})

export default CanvasGrid