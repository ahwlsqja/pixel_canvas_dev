import './globals.css'
import { WalletProvider } from '@/components/WalletProvider'

export const metadata = {
  title: 'Pixel Art DApp - Collaborative Canvas on Sui',
  description: 'Create collaborative pixel art and mint NFTs on the Sui blockchain',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en">
      <body>
        <WalletProvider>
          {children}
        </WalletProvider>
      </body>
    </html>
  )
}