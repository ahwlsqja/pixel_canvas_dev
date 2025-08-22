import Stats from '@/components/Stats'

export default function LeaderboardPage() {
  // Mock leaderboard data
  const topContributors = [
    { rank: 1, address: '0x1234...5678', pixels: 89, earnings: '15.2 SUI', canvases: 12 },
    { rank: 2, address: '0x2345...6789', pixels: 76, earnings: '12.8 SUI', canvases: 9 },
    { rank: 3, address: '0x3456...789a', pixels: 65, earnings: '10.5 SUI', canvases: 8 },
    { rank: 4, address: '0x4567...89ab', pixels: 54, earnings: '8.9 SUI', canvases: 7 },
    { rank: 5, address: '0x5678...9abc', pixels: 43, earnings: '7.2 SUI', canvases: 6 },
  ]

  const topCanvases = [
    { rank: 1, title: 'Sunset Dreams', finalBid: '25.5 SUI', contributors: 24, date: '2024-12-15' },
    { rank: 2, title: 'Ocean Waves', finalBid: '18.7 SUI', contributors: 19, date: '2024-12-14' },
    { rank: 3, title: 'City Lights', finalBid: '16.3 SUI', contributors: 22, date: '2024-12-13' },
    { rank: 4, title: 'Forest Path', finalBid: '14.9 SUI', contributors: 17, date: '2024-12-12' },
    { rank: 5, title: 'Mountain Peak', finalBid: '12.4 SUI', contributors: 15, date: '2024-12-11' },
  ]

  return (
    <div className="min-h-screen bg-gradient-to-b from-sui-bg via-gray-900 to-sui-bg">
      <div className="container mx-auto px-6 py-16">
        <div className="text-center mb-12">
          <h1 className="text-4xl font-bold text-white mb-4">Leaderboard</h1>
          <p className="text-gray-400 text-lg">
            Top contributors and highest valued artworks
          </p>
        </div>

        {/* Global Stats */}
        <div className="mb-12">
          <Stats />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Top Contributors */}
          <div className="glass-panel p-6 rounded-2xl">
            <h2 className="text-2xl font-bold text-white mb-6">🏆 Top Contributors</h2>
            <div className="space-y-4">
              {topContributors.map((contributor) => (
                <div 
                  key={contributor.rank}
                  className={`p-4 rounded-lg border ${
                    contributor.rank === 1 
                      ? 'bg-gradient-to-r from-yellow-500/10 to-orange-500/10 border-yellow-500/30' 
                      : contributor.rank === 2
                      ? 'bg-gradient-to-r from-gray-400/10 to-gray-500/10 border-gray-400/30'
                      : contributor.rank === 3
                      ? 'bg-gradient-to-r from-orange-600/10 to-orange-700/10 border-orange-600/30'
                      : 'bg-gray-800/30 border-gray-700'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold ${
                        contributor.rank === 1 ? 'bg-yellow-500 text-black' :
                        contributor.rank === 2 ? 'bg-gray-400 text-black' :
                        contributor.rank === 3 ? 'bg-orange-600 text-white' :
                        'bg-gray-600 text-white'
                      }`}>
                        {contributor.rank}
                      </div>
                      <div>
                        <div className="text-white font-medium">{contributor.address}</div>
                        <div className="text-sm text-gray-400">{contributor.canvases} canvases participated</div>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-white font-bold">{contributor.pixels} pixels</div>
                      <div className="text-sm text-green-400">{contributor.earnings}</div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Top Selling Canvases */}
          <div className="glass-panel p-6 rounded-2xl">
            <h2 className="text-2xl font-bold text-white mb-6">💎 Top Selling Canvases</h2>
            <div className="space-y-4">
              {topCanvases.map((canvas) => (
                <div 
                  key={canvas.rank}
                  className={`p-4 rounded-lg border ${
                    canvas.rank === 1 
                      ? 'bg-gradient-to-r from-purple-500/10 to-pink-500/10 border-purple-500/30' 
                      : 'bg-gray-800/30 border-gray-700'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold ${
                        canvas.rank === 1 ? 'bg-purple-500 text-white' :
                        canvas.rank === 2 ? 'bg-gray-400 text-black' :
                        canvas.rank === 3 ? 'bg-orange-600 text-white' :
                        'bg-gray-600 text-white'
                      }`}>
                        {canvas.rank}
                      </div>
                      <div>
                        <div className="text-white font-medium">{canvas.title}</div>
                        <div className="text-sm text-gray-400">
                          {canvas.contributors} contributors • {canvas.date}
                        </div>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-white font-bold">{canvas.finalBid}</div>
                      <div className="text-sm text-gray-400">Final bid</div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Additional Stats */}
        <div className="mt-12 grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="glass-panel p-6 rounded-2xl text-center">
            <div className="text-3xl font-bold text-sui-light-blue mb-2">156.7 SUI</div>
            <div className="text-gray-400">Total Volume Traded</div>
          </div>
          <div className="glass-panel p-6 rounded-2xl text-center">
            <div className="text-3xl font-bold text-green-400 mb-2">47</div>
            <div className="text-gray-400">Completed Canvases</div>
          </div>
          <div className="glass-panel p-6 rounded-2xl text-center">
            <div className="text-3xl font-bold text-yellow-400 mb-2">89</div>
            <div className="text-gray-400">Active Artists</div>
          </div>
        </div>
      </div>
    </div>
  )
}