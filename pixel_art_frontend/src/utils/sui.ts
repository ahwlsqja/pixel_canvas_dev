import { Transaction } from '@mysten/sui/transactions'
import { PaintAction, BidAction, CreateCanvasAction } from '@/types'

// Package ID would be set after deployment - Updated with your deployed package
export const PACKAGE_ID = import.meta.env.VITE_PACKAGE_ID || '0xc08a5fef274692bb823b57dc19a6233dee9982f58765d8367f75f1ed4991f3ba'
export const FACTORY_ID = import.meta.env.VITE_FACTORY_ID || '0x740442b9d14c8df490fe66f7025ffe54942c011c622239628e945461e17a355b'

// Helper functions for Sui transactions

export const createPaintPixelTransaction = (action: PaintAction) => {
  const tx = new Transaction()
  
  tx.moveCall({
    target: `${PACKAGE_ID}::canvas::paint_pixel`,
    arguments: [
      tx.object(action.canvasId),
      tx.pure.u8(action.x),
      tx.pure.u8(action.y), 
      tx.pure.u32(action.color),
      tx.object('0x6'), // Clock object
    ],
  })

  return tx
}

export const createBidTransaction = (action: BidAction, coinId: string) => {
  const tx = new Transaction()
  
  tx.moveCall({
    target: `${PACKAGE_ID}::canvas::place_bid`,
    arguments: [
      tx.object(action.canvasId),
      tx.object(coinId), // SUI coin for bidding
      tx.object('0x6'), // Clock object
    ],
  })

  return tx
}

export const createCanvasTransaction = (action: CreateCanvasAction, coinId: string) => {
  const tx = new Transaction()
  
  // Convert strings to bytes
  const titleBytes = Array.from(new TextEncoder().encode(action.title))
  const descBytes = Array.from(new TextEncoder().encode(action.description))
  
  tx.moveCall({
    target: `${PACKAGE_ID}::factory::create_canvas`,
    arguments: [
      tx.object(FACTORY_ID), // Factory object
      tx.pure.vector('u8', titleBytes),
      tx.pure.vector('u8', descBytes),
      tx.object(coinId), // Payment coin
      tx.object('0x6'), // Clock object
    ],
  })

  return tx
}

export const settleAuctionTransaction = (canvasId: string) => {
  const tx = new Transaction()
  
  tx.moveCall({
    target: `${PACKAGE_ID}::canvas::settle_auction`,
    arguments: [
      tx.object(canvasId),
      tx.object('0x6'), // Clock object
    ],
  })

  return tx
}

export const canSettleAuctionTransaction = (canvasId: string) => {
  const tx = new Transaction()
  
  tx.moveCall({
    target: `${PACKAGE_ID}::canvas::can_settle_auction`,
    arguments: [
      tx.object(canvasId),
      tx.object('0x6'), // Clock object
    ],
  })

  return tx
}

export const distributeRevenueTransaction = (canvasId: string) => {
  const tx = new Transaction()
  
  tx.moveCall({
    target: `${PACKAGE_ID}::canvas::distribute_revenue`,
    arguments: [
      tx.object(canvasId),
    ],
  })

  return tx
}

// Helper to format SUI amounts
export const formatSUI = (amount: string | number): string => {
  const num = typeof amount === 'string' ? parseFloat(amount) : amount
  return (num / 1_000_000_000).toFixed(2) // Convert MIST to SUI
}

// Helper to convert SUI to MIST
export const suiToMist = (sui: number): number => {
  return Math.floor(sui * 1_000_000_000)
}

// Helper to get color from number
export const numberToColor = (colorNum: number): string => {
  // Convert u32 color to hex
  return `#${colorNum.toString(16).padStart(6, '0')}`
}

// Helper to convert color to number  
export const colorToNumber = (color: string): number => {
  // Remove # and convert to number
  return parseInt(color.replace('#', ''), 16)
}

// Helper to format addresses
export const formatAddress = (address: string, length = 6): string => {
  if (!address) return ''
  return `${address.slice(0, length)}...${address.slice(-4)}`
}

// Helper to calculate time remaining
export const getTimeRemaining = (endTime: number): string => {
  const now = Date.now()
  const remaining = endTime - now
  
  if (remaining <= 0) return 'Ended'
  
  const hours = Math.floor(remaining / (1000 * 60 * 60))
  const minutes = Math.floor((remaining % (1000 * 60 * 60)) / (1000 * 60))
  
  if (hours > 24) {
    const days = Math.floor(hours / 24)
    return `${days}d ${hours % 24}h`
  }
  
  return `${hours}h ${minutes}m`
}

// Constants - Updated to match contract changes
export const CANVAS_SIZE = 8
export const TOTAL_PIXELS = CANVAS_SIZE * CANVAS_SIZE // 64 pixels
export const COOLDOWN_MS = 10000 // 10 seconds
export const CREATE_FEE = 100000000 // 0.1 SUI in MIST