import { useState, useEffect, useCallback } from 'react'
import { useCurrentAccount, useSuiClient, useSignAndExecuteTransaction } from '@mysten/dapp-kit'
import { Canvas, PaintAction, BidAction } from '@/types'
import { createPaintPixelTransaction, createBidTransaction } from '@/utils/sui'
import { PACKAGE_ID } from '../utils/sui'

export const useCanvas = () => {
  const account = useCurrentAccount()
  const client = useSuiClient()
  const { mutate: signAndExecute } = useSignAndExecuteTransaction()
  const [canvases, setCanvases] = useState<Canvas[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Mock data for development - replace with real Sui queries
  const mockCanvases: Canvas[] = [
    {
      id: '0x1234',
      title: 'Cosmic Voyage',
      description: 'A journey through space',
      creator: '0x1234...5678',
      proposer: '0x1234...5678',
      colors: new Array(576).fill(0),
      pixelCount: 245,
      contributors: {
        '0x1234...5678': 150,
        '0x9876...4321': 95
      },
      lastPaintMs: {},
      isCompleted: false,
      completionTime: undefined,
      auction: undefined
    }
  ]

  const fetchCanvases = useCallback(async () => {
    setLoading(true)
    setError(null)
    
    try {
      // Query for Canvas creation events to find all canvas objects
      const events = await client.queryEvents({
        query: {
          MoveEventType: `${PACKAGE_ID}::events::CanvasCreatedEvent`
        },
        limit: 50,
        order: 'descending'
      })

      const fetchedCanvases: Canvas[] = []
      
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
          
          // Parse contributors from Table structure
          let contributors: { [key: string]: number } = {}
          if (fields.contributors && fields.contributors.fields) {
            // Convert Sui Table to JS object
            const contributorEntries = fields.contributors.fields.contents || []
            contributorEntries.forEach((entry: any) => {
              if (entry.key && entry.value) {
                contributors[entry.key] = parseInt(entry.value) || 0
              }
            })
          }

          // Parse last_paint_ms from Table structure  
          let lastPaintMs: { [key: string]: number } = {}
          if (fields.last_paint_ms && fields.last_paint_ms.fields) {
            const paintEntries = fields.last_paint_ms.fields.contents || []
            paintEntries.forEach((entry: any) => {
              if (entry.key && entry.value) {
                lastPaintMs[entry.key] = parseInt(entry.value) || 0
              }
            })
          }

          // Parse auction if exists
          let auction = undefined
          if (fields.auction && fields.auction.fields) {
            auction = {
              startTime: parseInt(fields.auction.fields.start_time) || 0,
              endTime: parseInt(fields.auction.fields.end_time) || 0,
              highestBidder: fields.auction.fields.highest_bidder || undefined,
              highestBid: parseInt(fields.auction.fields.highest_bid) || 0,
              isSettled: fields.auction.fields.is_settled || false
            }
          }
              
              const canvas: Canvas = {
                id: canvasId,
                title: fields.title || `Canvas #${canvasId.slice(-8)}`,
                description: fields.description || 'A collaborative pixel art canvas',
                creator: fields.proposer, // Use proposer as creator
                proposer: fields.proposer,
                colors: fields.colors || new Array(576).fill(0),
                pixelCount: parseInt(fields.pixel_count) || 0,
                contributors,
                lastPaintMs,
                isCompleted: fields.is_completed || false,
                completionTime: fields.completion_time ? parseInt(fields.completion_time) : undefined,
                auction
              }
              
              fetchedCanvases.push(canvas)
            }
          } catch (error) {
            console.error('Error fetching canvas object:', canvasId, error)
          }
        }
      }
      
      // If no canvases found, use mock data for development
      setCanvases(fetchedCanvases.length > 0 ? fetchedCanvases : mockCanvases)
    } catch (err) {
      console.error('Error fetching canvases:', err)
      // Fall back to mock data on error
      setCanvases(mockCanvases)
      setError('Failed to fetch canvases, showing mock data')
    } finally {
      setLoading(false)
    }
  }, [client, account?.address])

  const paintPixel = useCallback(async (action: PaintAction) => {
    if (!account?.address) {
      throw new Error('Wallet not connected')
    }

    setLoading(true)
    setError(null)

    try {
      const tx = createPaintPixelTransaction(action)
      
      signAndExecute(
        {
          transaction: tx,
        },
        {
          onSuccess: (result: any) => {
            console.log('Pixel painted successfully:', result)
            // Update local state
            setCanvases(prev => prev.map(canvas => 
              canvas.id === action.canvasId 
                ? {
                    ...canvas,
                    colors: canvas.colors.map((color, index) => {
                      const x = index % 24
                      const y = Math.floor(index / 24)
                      return x === action.x && y === action.y ? action.color : color
                    }),
                    pixelCount: canvas.pixelCount + 1
                  }
                : canvas
            ))
          },
          onError: (error: any) => {
            console.error('Error painting pixel:', error)
            setError('Failed to paint pixel')
          }
        }
      )
    } catch (err) {
      console.error('Error painting pixel:', err)
      setError('Failed to paint pixel')
    } finally {
      setLoading(false)
    }
  }, [account?.address, signAndExecute])

  const placeBid = useCallback(async (action: BidAction) => {
    if (!account?.address) {
      throw new Error('Wallet not connected')
    }

    setLoading(true)
    setError(null)

    try {
      // TODO: Get appropriate coin object for the bid amount
      const coinId = '0x...' // This should be obtained from user's coins
      
      const tx = createBidTransaction(action, coinId)
      
      signAndExecute(
        {
          transaction: tx,
        },
        {
          onSuccess: (result: any) => {
            console.log('Bid placed successfully:', result)
            // Update local state
            setCanvases(prev => prev.map(canvas => 
              canvas.id === action.canvasId && canvas.auction
                ? {
                    ...canvas,
                    auction: {
                      ...canvas.auction,
                      highestBidder: account.address,
                      highestBid: action.amount
                    }
                  }
                : canvas
            ))
          },
          onError: (error: any) => {
            console.error('Error placing bid:', error)
            setError('Failed to place bid')
          }
        }
      )
    } catch (err) {
      console.error('Error placing bid:', err)
      setError('Failed to place bid')
    } finally {
      setLoading(false)
    }
  }, [account?.address, signAndExecute])

  useEffect(() => {
    if (account?.address) {
      fetchCanvases()
    }
  }, [account?.address, fetchCanvases])

  return {
    canvases,
    loading,
    error,
    paintPixel,
    placeBid,
    refetch: fetchCanvases
  }
}