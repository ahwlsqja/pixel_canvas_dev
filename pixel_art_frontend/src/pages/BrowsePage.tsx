import CanvasList from '@/components/CanvasList'

export default function BrowsePage() {
  return (
    <div className="min-h-screen bg-gradient-to-b from-sui-bg via-gray-900 to-sui-bg">
      <div className="container mx-auto px-6 py-16">
        <div className="text-center mb-12">
          <h1 className="text-4xl font-bold text-white mb-4">Browse Canvases</h1>
          <p className="text-gray-400 text-lg max-w-2xl mx-auto">
            Discover ongoing collaborative art projects and completed masterpieces
          </p>
        </div>

        <div className="mb-8">
          <div className="flex justify-center">
            <div className="bg-gray-800/50 backdrop-blur-sm rounded-lg p-1 border border-gray-700">
              <button className="px-6 py-3 rounded-md bg-sui-light-blue text-white shadow-lg">
                All Canvases
              </button>
              <button className="px-6 py-3 rounded-md text-gray-400 hover:text-white hover:bg-gray-700/50 transition-all duration-200">
                In Progress
              </button>
              <button className="px-6 py-3 rounded-md text-gray-400 hover:text-white hover:bg-gray-700/50 transition-all duration-200">
                Completed
              </button>
              <button className="px-6 py-3 rounded-md text-gray-400 hover:text-white hover:bg-gray-700/50 transition-all duration-200">
                In Auction
              </button>
            </div>
          </div>
        </div>

        <CanvasList />
      </div>
    </div>
  )
}