export interface Canvas {
  id: string
  title: string
  description: string
  creator: string
  proposer: string
  colors: number[]
  pixelCount: number
  contributors: { [address: string]: number }
  lastPaintMs: { [address: string]: number }
  isCompleted: boolean
  completionTime?: number
  auction?: Auction
}

export interface Auction {
  startTime: number
  endTime: number
  highestBidder?: string
  highestBid: number
  isSettled: boolean
}

export interface NFT {
  id: string
  canvasId: string
  title: string
  description: string
  imageUrl: string
  pixelHash: number[]
  totalPixels: number
  contributors: string[]
  completionTime: number
  owner: string
  creator: string
}

export interface Pixel {
  x: number
  y: number
  color: string
  painted: boolean
  painter?: string
  timestamp?: number
}

export interface PaintAction {
  canvasId: string
  x: number
  y: number
  color: number
}

export interface BidAction {
  canvasId: string
  amount: number
}

export interface CreateCanvasAction {
  title: string
  description: string
  payment: number
}

export interface WalletState {
  address?: string
  connected: boolean
  balance?: number
}

export interface AppState {
  canvases: Canvas[]
  selectedCanvas?: Canvas
  wallet: WalletState
  loading: boolean
  error?: string
}