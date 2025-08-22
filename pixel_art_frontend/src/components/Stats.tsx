'use client'

import { useState } from 'react'

interface StatCard {
  title: string
  value: string
  change: string
  trend: 'up' | 'down' | 'neutral'
  icon: string
}

const stats: StatCard[] = [
  {
    title: 'Total Canvases',
    value: '1,247',
    change: '+12%',
    trend: 'up',
    icon: '🎨'
  },
  {
    title: 'NFTs Minted',
    value: '856',
    change: '+8%',
    trend: 'up',
    icon: '🖼️'
  },
  {
    title: 'Active Artists',
    value: '3,421',
    change: '+24%',
    trend: 'up',
    icon: '👥'
  },
  {
    title: 'Total Volume',
    value: '124 SUI',
    change: '+15%',
    trend: 'up',
    icon: '💎'
  }
]

const recentActivity = [
  {
    type: 'canvas_created',
    user: '0x1234...5678',
    action: 'created canvas "Cosmic Dreams"',
    time: '5 minutes ago',
    amount: null
  },
  {
    type: 'bid_placed',
    user: '0x9876...4321',
    action: 'bid 15.2 SUI on "Digital Waves"',
    time: '12 minutes ago',
    amount: '15.2 SUI'
  },
  {
    type: 'pixel_painted',
    user: '0x5555...7777',
    action: 'painted 5 pixels in "Neon Nights"',
    time: '18 minutes ago',
    amount: null
  },
  {
    type: 'nft_minted',
    user: '0x8888...9999',
    action: 'minted NFT "Retro Future"',
    time: '25 minutes ago',
    amount: null
  },
  {
    type: 'auction_won',
    user: '0x1111...2222',
    action: 'won auction for "Space Odyssey"',
    time: '1 hour ago',
    amount: '28.7 SUI'
  }
]

const topContributors = [
  { rank: 1, address: '0x1234...5678', pixels: 2847, canvases: 23, nfts: 12 },
  { rank: 2, address: '0x9876...4321', pixels: 2134, canvases: 18, nfts: 8 },
  { rank: 3, address: '0x5555...7777', pixels: 1923, canvases: 15, nfts: 7 },
  { rank: 4, address: '0x8888...9999', pixels: 1756, canvases: 12, nfts: 6 },
  { rank: 5, address: '0x1111...2222', pixels: 1642, canvases: 11, nfts: 5 }
]

export default function Stats() {
  const [activeTab, setActiveTab] = useState<'overview' | 'activity' | 'leaderboard'>('overview')

  const getActionIcon = (type: string) => {
    switch (type) {
      case 'canvas_created': return '🎨'
      case 'bid_placed': return '💰'
      case 'pixel_painted': return '🖌️'
      case 'nft_minted': return '🖼️'
      case 'auction_won': return '🏆'
      default: return '📝'
    }
  }

  const getTrendIcon = (trend: string) => {
    switch (trend) {
      case 'up': return '📈'
      case 'down': return '📉'
      default: return '➡️'
    }
  }

  const getTrendColor = (trend: string) => {
    switch (trend) {
      case 'up': return 'text-sui-green'
      case 'down': return 'text-red-400'
      default: return 'text-gray-400'
    }
  }

  return (
    <div className="max-w-7xl mx-auto">
      <div className="bg-gray-800/50 backdrop-blur-sm border border-gray-700 rounded-xl p-8">
        {/* Header */}
        <div className="mb-8">
          <h2 className="text-3xl font-bold text-white mb-2">Platform Statistics</h2>
          <p className="text-gray-400">Real-time insights into the Pixel Art DApp ecosystem</p>
        </div>

        {/* Tabs */}
        <div className="flex bg-gray-700/50 rounded-lg p-1 mb-8">
          {['overview', 'activity', 'leaderboard'].map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab as any)}
              className={`flex-1 px-4 py-3 rounded-md text-sm font-medium transition-all duration-200 capitalize ${
                activeTab === tab
                  ? 'bg-sui-light-blue text-white'
                  : 'text-gray-400 hover:text-white'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>

        {/* Overview Tab */}
        {activeTab === 'overview' && (
          <div className="space-y-8">
            {/* Stats Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              {stats.map((stat, index) => (
                <div
                  key={index}
                  className="bg-gray-900/50 border border-gray-700 rounded-lg p-6 hover:border-sui-light-blue/50 transition-all duration-200"
                >
                  <div className="flex items-center justify-between mb-4">
                    <span className="text-2xl">{stat.icon}</span>
                    <span className={`text-sm font-medium flex items-center gap-1 ${getTrendColor(stat.trend)}`}>
                      {getTrendIcon(stat.trend)} {stat.change}
                    </span>
                  </div>
                  <div className="text-2xl font-bold text-white mb-1">{stat.value}</div>
                  <div className="text-gray-400 text-sm">{stat.title}</div>
                </div>
              ))}
            </div>

            {/* Charts Placeholder */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="bg-gray-900/50 border border-gray-700 rounded-lg p-6">
                <h3 className="text-lg font-semibold text-white mb-4">Canvas Creation Over Time</h3>
                <div className="h-64 bg-gray-800/50 rounded-lg flex items-center justify-center">
                  <span className="text-gray-400">📊 Chart Coming Soon</span>
                </div>
              </div>
              <div className="bg-gray-900/50 border border-gray-700 rounded-lg p-6">
                <h3 className="text-lg font-semibold text-white mb-4">Trading Volume</h3>
                <div className="h-64 bg-gray-800/50 rounded-lg flex items-center justify-center">
                  <span className="text-gray-400">📈 Chart Coming Soon</span>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Activity Tab */}
        {activeTab === 'activity' && (
          <div className="space-y-4">
            <h3 className="text-xl font-semibold text-white mb-6">Recent Activity</h3>
            {recentActivity.map((activity, index) => (
              <div
                key={index}
                className="bg-gray-900/50 border border-gray-700 rounded-lg p-4 hover:border-sui-light-blue/30 transition-all duration-200"
              >
                <div className="flex items-start gap-4">
                  <span className="text-2xl">{getActionIcon(activity.type)}</span>
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="font-mono text-sui-light-blue text-sm">{activity.user}</span>
                      <span className="text-gray-300">{activity.action}</span>
                    </div>
                    <div className="flex items-center gap-4 text-sm text-gray-400">
                      <span>{activity.time}</span>
                      {activity.amount && (
                        <span className="text-sui-orange font-semibold">{activity.amount}</span>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Leaderboard Tab */}
        {activeTab === 'leaderboard' && (
          <div className="space-y-6">
            <h3 className="text-xl font-semibold text-white mb-6">Top Contributors</h3>
            <div className="bg-gray-900/50 border border-gray-700 rounded-lg overflow-hidden">
              <div className="grid grid-cols-5 gap-4 p-4 border-b border-gray-700 bg-gray-800/50">
                <span className="text-gray-400 text-sm font-medium">Rank</span>
                <span className="text-gray-400 text-sm font-medium">Artist</span>
                <span className="text-gray-400 text-sm font-medium">Pixels Painted</span>
                <span className="text-gray-400 text-sm font-medium">Canvases</span>
                <span className="text-gray-400 text-sm font-medium">NFTs Owned</span>
              </div>
              {topContributors.map((contributor) => (
                <div
                  key={contributor.rank}
                  className="grid grid-cols-5 gap-4 p-4 border-b border-gray-700/50 hover:bg-gray-800/30 transition-colors duration-200"
                >
                  <div className="flex items-center gap-2">
                    <span className={`
                      w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold
                      ${contributor.rank === 1 ? 'bg-yellow-500 text-black' : 
                        contributor.rank === 2 ? 'bg-gray-400 text-black' :
                        contributor.rank === 3 ? 'bg-amber-600 text-white' :
                        'bg-gray-700 text-gray-300'}
                    `}>
                      {contributor.rank}
                    </span>
                  </div>
                  <span className="font-mono text-sui-light-blue text-sm">{contributor.address}</span>
                  <span className="text-white font-semibold">{contributor.pixels.toLocaleString()}</span>
                  <span className="text-sui-green">{contributor.canvases}</span>
                  <span className="text-sui-purple">{contributor.nfts}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}