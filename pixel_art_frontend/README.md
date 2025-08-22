# Pixel Art DApp Frontend

A collaborative pixel art creation platform built on the Sui blockchain. Create, collaborate, and mint pixel art as NFTs with seamless wallet integration.

## Features

- **Collaborative Canvas**: Work with other artists on 24x24 pixel canvases
- **Real-time Updates**: See other artists' contributions in real-time
- **NFT Minting**: Completed canvases are automatically minted as NFTs
- **Auction System**: Bid on completed artworks
- **Wallet Integration**: Seamless connection with Sui wallets
- **Statistics Dashboard**: Track platform activity and leaderboards

## Tech Stack

- **Frontend**: Next.js 15, React 19, TypeScript
- **Styling**: Tailwind CSS with custom Sui-inspired design system
- **Blockchain**: Sui blockchain integration with @mysten/dapp-kit
- **State Management**: React hooks with @tanstack/react-query
- **UI Components**: Custom components inspired by Sui's design language

## Getting Started

### Prerequisites

- Node.js 18+ and npm
- A Sui wallet (Sui Wallet, Suiet, etc.)

### Installation

1. Clone the repository:
```bash
git clone <your-repo>
cd pixel_art_frontend
```

2. Install dependencies:
```bash
npm install
```

3. Set up environment variables:
```bash
cp .env.example .env.local
```

Edit `.env.local` with your configuration:
```
NEXT_PUBLIC_PACKAGE_ID=0x... # Your deployed Move package ID
NEXT_PUBLIC_FACTORY_ID=0x... # Factory object ID
NEXT_PUBLIC_NETWORK=testnet  # or mainnet
```

4. Run the development server:
```bash
npm run dev
```

5. Open [http://localhost:3000](http://localhost:3000) in your browser.

## Deployment

### Deploy to Vercel

1. Push your code to GitHub
2. Connect your repository to Vercel
3. Set environment variables in Vercel dashboard
4. Deploy

### Deploy to Other Platforms

Build the project:
```bash
npm run build
npm run start
```

## Project Structure

```
src/
├── app/                 # Next.js app router pages
│   ├── globals.css     # Global styles with Sui design system
│   ├── layout.tsx      # Root layout with providers
│   └── page.tsx        # Main application page
├── components/         # React components
│   ├── Header.tsx      # Navigation and wallet connection
│   ├── Hero.tsx        # Landing page hero section
│   ├── CanvasGrid.tsx  # Interactive pixel canvas
│   ├── CanvasList.tsx  # Canvas gallery
│   ├── Stats.tsx       # Statistics dashboard
│   └── WalletProvider.tsx # Sui wallet integration
├── hooks/              # Custom React hooks
│   └── useCanvas.ts    # Canvas state management
├── types/              # TypeScript type definitions
│   └── index.ts        # Shared interfaces
└── utils/              # Utility functions
    └── sui.ts          # Sui blockchain interactions
```

## Key Components

### CanvasGrid
Interactive 24x24 pixel grid where users can paint pixels. Features:
- Real-time collaboration
- Color palette selection
- Progress tracking
- Cooldown management

### CanvasList
Gallery of all canvases with filtering and sorting:
- Active, completed, and auctioning canvases
- Preview thumbnails
- Contribution statistics

### Stats
Platform analytics dashboard:
- Real-time activity feed
- Contributor leaderboards
- Usage statistics

## Blockchain Integration

The frontend integrates with Sui Move smart contracts:

- **Canvas Creation**: Users can create new collaborative canvases
- **Pixel Painting**: Paint pixels with transaction fees and cooldowns
- **Auctions**: Bid on completed canvases
- **NFT Minting**: Automatic NFT creation for completed artworks

## Design System

Inspired by Sui's official design language:

### Colors
- `sui-blue`: #1F2937 - Primary dark blue
- `sui-light-blue`: #3B82F6 - Interactive elements
- `sui-purple`: #8B5CF6 - Accents and gradients
- `sui-green`: #10B981 - Success states
- `sui-orange`: #F59E0B - Warnings and highlights

### Typography
- **Primary**: Inter font family
- **Code/Mono**: JetBrains Mono for addresses and technical content

### Components
- Glass-morphism cards with backdrop blur
- Gradient buttons with hover animations
- Subtle border animations
- Custom pixel grid styling

## Contributing

1. Fork the repository
2. Create a feature branch: `git checkout -b feature/amazing-feature`
3. Commit changes: `git commit -m 'Add amazing feature'`
4. Push to branch: `git push origin feature/amazing-feature`
5. Open a Pull Request

## Environment Variables

```bash
# Required
NEXT_PUBLIC_PACKAGE_ID=0x...     # Deployed Move package ID
NEXT_PUBLIC_FACTORY_ID=0x...     # Factory object ID
NEXT_PUBLIC_NETWORK=testnet      # Sui network (testnet/mainnet)

# Optional
NEXT_PUBLIC_ANALYTICS_ID=        # Analytics tracking ID
```

## License

MIT License - see LICENSE file for details.

## Links

- [Sui Documentation](https://docs.sui.io/)
- [Sui dApp Kit](https://sdk.mystenlabs.com/dapp-kit)
- [Move Language Guide](https://docs.sui.io/concepts/sui-move-concepts)