'use client'

import { useState, useEffect } from 'react'

export default function Hero() {
  const [currentWord, setCurrentWord] = useState(0)
  const words = ['Create', 'Collaborate', 'Mint', 'Collect']

  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentWord((prev) => (prev + 1) % words.length)
    }, 2000)
    return () => clearInterval(interval)
  }, [words.length])

  return (
    <section className="relative overflow-hidden py-20 px-6">
      {/* Background Effects */}
      <div className="absolute inset-0">
        <div className="absolute top-1/4 left-1/4 w-64 h-64 bg-sui-light-blue/10 rounded-full blur-3xl"></div>
        <div className="absolute bottom-1/4 right-1/4 w-64 h-64 bg-sui-purple/10 rounded-full blur-3xl"></div>
        <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-sui-green/5 rounded-full blur-3xl"></div>
      </div>

      <div className="container mx-auto text-center relative z-10">
        {/* Main Heading */}
        <div className="mb-8">
          <h1 className="text-5xl md:text-7xl font-bold mb-4">
            <span className="bg-gradient-to-r from-white via-gray-200 to-gray-300 bg-clip-text text-transparent">
              Pixel Art on 
            </span>
            <br />
            <span className="bg-gradient-to-r from-sui-light-blue via-sui-purple to-sui-green bg-clip-text text-transparent">
              Sui Blockchain
            </span>
          </h1>
          
          <div className="text-xl md:text-2xl text-gray-400 mb-8 h-8">
            <span className="inline-block">
              {words[currentWord]} collaborative pixel art and earn rewards
            </span>
          </div>
        </div>

        {/* Description */}
        <p className="text-lg md:text-xl text-gray-300 max-w-3xl mx-auto mb-12 leading-relaxed">
          Join a decentralized canvas where every pixel matters. Collaborate with artists worldwide, 
          create stunning pixel art, and mint your contributions as NFTs on the Sui blockchain.
        </p>

        {/* CTA Buttons */}
        <div className="flex flex-col sm:flex-row gap-4 justify-center items-center">
          <button className="bg-gradient-to-r from-sui-light-blue to-sui-purple hover:from-sui-purple hover:to-sui-light-blue text-white font-semibold px-8 py-4 rounded-lg transition-all duration-300 transform hover:scale-105 glow-blue">
            Start Creating
          </button>
          <button className="border border-gray-600 hover:border-gray-400 text-gray-300 hover:text-white font-semibold px-8 py-4 rounded-lg transition-all duration-300 backdrop-blur-sm">
            Explore Gallery
          </button>
        </div>

        {/* Stats */}
        <div className="mt-16 grid grid-cols-2 md:grid-cols-4 gap-8 max-w-4xl mx-auto">
          <div className="bg-gray-800/30 backdrop-blur-sm border border-gray-700/50 rounded-lg p-6">
            <div className="text-2xl md:text-3xl font-bold text-sui-light-blue mb-2">1,247</div>
            <div className="text-gray-400 text-sm">Canvases Created</div>
          </div>
          <div className="bg-gray-800/30 backdrop-blur-sm border border-gray-700/50 rounded-lg p-6">
            <div className="text-2xl md:text-3xl font-bold text-sui-purple mb-2">856</div>
            <div className="text-gray-400 text-sm">NFTs Minted</div>
          </div>
          <div className="bg-gray-800/30 backdrop-blur-sm border border-gray-700/50 rounded-lg p-6">
            <div className="text-2xl md:text-3xl font-bold text-sui-green mb-2">3,421</div>
            <div className="text-gray-400 text-sm">Active Artists</div>
          </div>
          <div className="bg-gray-800/30 backdrop-blur-sm border border-gray-700/50 rounded-lg p-6">
            <div className="text-2xl md:text-3xl font-bold text-sui-orange mb-2">124 SUI</div>
            <div className="text-gray-400 text-sm">Total Volume</div>
          </div>
        </div>
      </div>
    </section>
  )
}