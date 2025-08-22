import Hero from '@/components/Hero'
import CanvasList from '@/components/CanvasList'

export default function HomePage() {
  return (
    <div className="min-h-screen bg-gradient-to-b from-sui-bg via-gray-900 to-sui-bg">
      <Hero />
      
      {/* Featured Canvases */}
      <div className="container mx-auto px-6 py-8">
        <div className="text-center mb-8">
          <h2 className="text-3xl font-bold text-white mb-4">Active Canvases</h2>
          <p className="text-gray-400 max-w-2xl mx-auto">
            Join ongoing collaborative art projects or browse completed masterpieces
          </p>
        </div>
        
        <CanvasList />
      </div>
    </div>
  )
}