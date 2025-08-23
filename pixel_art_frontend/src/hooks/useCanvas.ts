import { useState, useEffect, useCallback } from 'react'
import { useCurrentAccount, useSuiClient, useSignAndExecuteTransaction } from '@mysten/dapp-kit'
import { Canvas, PaintAction, BidAction } from '@/types'
import { createPaintPixelTransaction, createBidTransaction } from '@/utils/sui'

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
      colors: new Array(64).fill(0),
      pixelCount: 13,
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

      //  const result = await client.getOwnedObjects({
      //    owner: account?.address || '',
      //    filter: { Package: PACKAGE_ID }
      // })
      

      setCanvases(mockCanvases)
    } catch (err) {
      console.error('Error fetching canvases:', err)
      setError('Failed to fetch canvases')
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
          onSuccess: (result) => {
            console.log('Pixel painted successfully:', result)
            // Update local state
            setCanvases(prev => prev.map(canvas => 
              canvas.id === action.canvasId 
                ? {
                    ...canvas,
                    colors: canvas.colors.map((color, index) => {
                      const x = index % 8
                      const y = Math.floor(index / 8)
                      return x === action.x && y === action.y ? action.color : color
                    }),
                    pixelCount: canvas.pixelCount + 1
                  }
                : canvas
            ))
          },
          onError: (error) => {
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
          onSuccess: (result) => {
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
          onError: (error) => {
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