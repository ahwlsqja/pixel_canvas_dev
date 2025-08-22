'use client'

import { useCurrentAccount, useDisconnectWallet } from '@mysten/dapp-kit'
import { ConnectButton } from '@mysten/dapp-kit'

export default function Header() {
  const account = useCurrentAccount()
  const { mutate: disconnect } = useDisconnectWallet()

  const formatAddress = (address: string) => {
    return `${address.slice(0, 6)}...${address.slice(-4)}`
  }

  return (
    <header className="header">
      <div className="container">
        <div className="header-content">
          {/* Logo and Brand */}
          <div className="logo">
            <div className="logo-icon">
              🎨
            </div>
            <div>
              <h1 style={{fontSize: '1.25rem', fontWeight: 'bold', color: 'white', margin: 0}}>Pixel Art DApp</h1>
              <p style={{fontSize: '0.875rem', color: '#9CA3AF', margin: 0}}>Collaborative Canvas on Sui</p>
            </div>
          </div>

          {/* Navigation Links */}
          <nav className="nav">
            <a href="#create">Create</a>
            <a href="#browse">Browse</a>
            <a href="#marketplace">Marketplace</a>
            <a href="#docs">Docs</a>
          </nav>

          {/* Wallet Connection */}
          <div style={{display: 'flex', alignItems: 'center', gap: '1rem'}}>
            {account ? (
              <div style={{display: 'flex', alignItems: 'center', gap: '0.75rem'}}>
                <div style={{
                  background: 'rgba(31, 41, 55, 0.5)',
                  backdropFilter: 'blur(4px)',
                  border: '1px solid rgba(75, 85, 99, 0.5)',
                  borderRadius: '0.5rem',
                  padding: '0.5rem 1rem'
                }}>
                  <div style={{display: 'flex', alignItems: 'center', gap: '0.5rem'}}>
                    <div style={{
                      width: '0.5rem',
                      height: '0.5rem',
                      background: '#10B981',
                      borderRadius: '50%'
                    }}></div>
                    <span style={{fontSize: '0.875rem', fontFamily: 'JetBrains Mono, monospace', color: '#D1D5DB'}}>
                      {formatAddress(account.address)}
                    </span>
                  </div>
                </div>
                <button
                  onClick={() => disconnect()}
                  className="btn-secondary"
                  style={{
                    background: 'rgba(239, 68, 68, 0.2)',
                    borderColor: 'rgba(239, 68, 68, 0.3)',
                    color: '#F87171'
                  }}
                >
                  Disconnect
                </button>
              </div>
            ) : (
              <button className="btn-primary">
                Connect Wallet
              </button>
            )}
          </div>
        </div>
      </div>
    </header>
  )
}