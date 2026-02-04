'use client'

import { useState } from 'react'

interface PainPoint {
  keyword: string
  frequency: number
  exampleReviews: string[]
}

interface StoreAnalysisReport {
  platform: 'apple' | 'google'
  category: string
  totalAppsAnalyzed: number
  totalReviewsAnalyzed: number
  overallAverageRating: number
  topPainPoints: PainPoint[]
  commonComplaints: string[]
  improvementIdeas: string[]
  appOpportunities: AppOpportunity[]
  summary: string
  analyzedApps: {
    appId: string
    appName: string
    rating: number
    reviewCount: number
    topPainPoints: string[]
  }[]
}

interface AppOpportunity {
  idea: string
  painPointsAddressed: string[]
  potentialMarketSize: string
  difficulty: 'Low' | 'Medium' | 'High'
  description: string
}

interface ApiResponse {
  success: boolean
  data: StoreAnalysisReport
}

export default function AppReviewsPage() {
  const [platform, setPlatform] = useState<'apple' | 'google'>('apple')
  const [category, setCategory] = useState('games')
  const [appsLimit, setAppsLimit] = useState(50)
  const [reviewsPerApp, setReviewsPerApp] = useState(20)
  const [isAnalyzing, setIsAnalyzing] = useState(false)
  const [result, setResult] = useState<ApiResponse | null>(null)
  const [error, setError] = useState<string>('')

  const categories = [
    'games', 'business', 'social', 'productivity', 'lifestyle',
    'entertainment', 'education', 'utilities', 'health', 'finance'
  ]

  const handleAnalyze = async () => {
    setIsAnalyzing(true)
    setError('')
    setResult(null)

    try {
      const response = await fetch('/api/app-reviews', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ platform, category, appsLimit, reviewsPerApp })
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || 'Failed to analyze app store')
      }

      setResult(data)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred')
    } finally {
      setIsAnalyzing(false)
    }
  }

  return (
    <div className="min-h-screen bg-gray-50 p-8">
      <div className="max-w-6xl mx-auto">
        <div className="bg-white rounded-lg shadow-lg p-6 mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">
            Indie App Store Opportunity Analyzer
          </h1>
          <p className="text-gray-600 mb-6">
            Discover market gaps by analyzing indie apps only (excludes major companies like Google, Microsoft, Apple, etc.).
            Find real opportunities where you can actually compete as an independent developer.
          </p>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Platform
              </label>
              <select
                value={platform}
                onChange={(e) => setPlatform(e.target.value as 'apple' | 'google')}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="apple">Apple App Store</option>
                <option value="google">Google Play Store</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Category
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                {categories.map(cat => (
                  <option key={cat} value={cat}>
                    {cat.charAt(0).toUpperCase() + cat.slice(1)}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Apps to Analyze
              </label>
              <input
                type="number"
                value={appsLimit}
                onChange={(e) => setAppsLimit(Number(e.target.value))}
                min="5"
                max="50"
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              <p className="text-xs text-gray-500 mt-1">Maximum 50 apps (filtered from top 150)</p>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Reviews per App
              </label>
              <input
                type="number"
                value={reviewsPerApp}
                onChange={(e) => setReviewsPerApp(Number(e.target.value))}
                min="10"
                max="50"
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>

          <button
            onClick={handleAnalyze}
            disabled={isAnalyzing}
            className="bg-blue-600 text-white px-6 py-2 rounded-md hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isAnalyzing ? 'Analyzing Indie Apps...' : 'Analyze Indie Apps'}
          </button>

          <div className="mt-4 p-4 bg-blue-50 border border-blue-200 rounded-md">
            <p className="text-sm text-blue-800">
              <strong>🎯 Focus:</strong> Only analyzes indie developer apps. Major companies (Google, Microsoft, Apple, Facebook, etc.) are automatically filtered out so you can find realistic opportunities for independent developers.
            </p>
          </div>

          {error && (
            <div className="mt-4 p-4 bg-red-50 border border-red-200 rounded-md">
              <p className="text-red-800">{error}</p>
            </div>
          )}
        </div>

        {result && result.success && (
          <div className="space-y-6">
            {/* Summary Card */}
            <div className="bg-white rounded-lg shadow-lg p-6">
              <h2 className="text-2xl font-bold text-gray-900 mb-4">
                {result.data.platform === 'apple' ? '🍎' : '🤖'} {result.data.category.charAt(0).toUpperCase() + result.data.category.slice(1)} Category Analysis
              </h2>

              <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
                <div className="bg-blue-50 p-4 rounded-lg">
                  <h3 className="font-semibold text-blue-900">Apps Analyzed</h3>
                  <p className="text-2xl font-bold text-blue-600">{result.data.totalAppsAnalyzed}</p>
                </div>
                <div className="bg-green-50 p-4 rounded-lg">
                  <h3 className="font-semibold text-green-900">Total Reviews</h3>
                  <p className="text-2xl font-bold text-green-600">{result.data.totalReviewsAnalyzed}</p>
                </div>
                <div className="bg-yellow-50 p-4 rounded-lg">
                  <h3 className="font-semibold text-yellow-900">Avg Rating</h3>
                  <p className="text-2xl font-bold text-yellow-600">{result.data.overallAverageRating.toFixed(1)} ⭐</p>
                </div>
                <div className="bg-purple-50 p-4 rounded-lg">
                  <h3 className="font-semibold text-purple-900">Opportunities</h3>
                  <p className="text-2xl font-bold text-purple-600">{result.data.appOpportunities.length}</p>
                </div>
              </div>

              <div className="bg-gray-50 p-4 rounded-lg">
                <h3 className="font-semibold text-gray-900 mb-2">Analysis Summary</h3>
                <p className="text-gray-700">{result.data.summary}</p>
              </div>
            </div>

            {/* Top Pain Points */}
            <div className="bg-white rounded-lg shadow-lg p-6">
              <h3 className="text-xl font-bold text-gray-900 mb-4">Top Pain Points Across Category</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {result.data.topPainPoints.slice(0, 12).map((point, index) => (
                  <div key={point.keyword} className="border border-gray-200 rounded-lg p-4">
                    <div className="flex justify-between items-center mb-2">
                      <h4 className="font-semibold text-gray-900">{point.keyword}</h4>
                      <span className="bg-red-100 text-red-800 px-2 py-1 rounded text-sm">
                        {point.frequency} mentions
                      </span>
                    </div>
                    <div className="space-y-1">
                      {point.exampleReviews.slice(0, 2).map((review, i) => (
                        <p key={i} className="text-sm text-gray-600 italic">"{review}"</p>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* App Opportunities */}
            <div className="bg-white rounded-lg shadow-lg p-6">
              <h3 className="text-xl font-bold text-gray-900 mb-4">💡 App Development Opportunities</h3>
              <div className="space-y-4">
                {result.data.appOpportunities.map((opportunity, index) => (
                  <div key={index} className="border border-green-200 bg-green-50 rounded-lg p-4">
                    <div className="flex justify-between items-start mb-3">
                      <h4 className="font-semibold text-green-900 text-lg">{opportunity.idea}</h4>
                      <div className="flex space-x-2">
                        <span className={`px-2 py-1 rounded text-xs font-medium ${
                          opportunity.potentialMarketSize === 'High' ? 'bg-green-200 text-green-800' :
                          opportunity.potentialMarketSize === 'Medium' ? 'bg-yellow-200 text-yellow-800' :
                          'bg-gray-200 text-gray-800'
                        }`}>
                          {opportunity.potentialMarketSize} Market
                        </span>
                        <span className={`px-2 py-1 rounded text-xs font-medium ${
                          opportunity.difficulty === 'Low' ? 'bg-blue-200 text-blue-800' :
                          opportunity.difficulty === 'Medium' ? 'bg-orange-200 text-orange-800' :
                          'bg-red-200 text-red-800'
                        }`}>
                          {opportunity.difficulty} Difficulty
                        </span>
                      </div>
                    </div>
                    <p className="text-green-800 mb-2">{opportunity.description}</p>
                    <div className="flex flex-wrap gap-1">
                      {opportunity.painPointsAddressed.map((point, i) => (
                        <span key={i} className="bg-green-200 text-green-700 px-2 py-1 rounded text-xs">
                          Solves: {point}
                        </span>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Analyzed Apps */}
            <div className="bg-white rounded-lg shadow-lg p-6">
              <h3 className="text-xl font-bold text-gray-900 mb-4">📱 Analyzed Apps</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {result.data.analyzedApps.map((app, index) => (
                  <div key={index} className="border border-gray-200 rounded-lg p-4">
                    <div className="flex justify-between items-start mb-2">
                      <h4 className="font-semibold text-gray-900">{app.appName}</h4>
                      <span className="bg-blue-100 text-blue-800 px-2 py-1 rounded text-sm">
                        {app.rating.toFixed(1)} ⭐
                      </span>
                    </div>
                    <p className="text-sm text-gray-600 mb-2">{app.reviewCount} reviews analyzed</p>
                    {app.topPainPoints.length > 0 && (
                      <div className="flex flex-wrap gap-1">
                        {app.topPainPoints.map((point, i) => (
                          <span key={i} className="bg-red-100 text-red-700 px-2 py-1 rounded text-xs">
                            {point}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>

            {/* Improvement Ideas */}
            <div className="bg-white rounded-lg shadow-lg p-6">
              <h3 className="text-xl font-bold text-gray-900 mb-4">🔧 General Improvement Ideas</h3>
              <ul className="space-y-2">
                {result.data.improvementIdeas.map((idea, index) => (
                  <li key={index} className="flex items-start">
                    <span className="bg-blue-100 text-blue-800 px-2 py-1 rounded text-sm mr-3 mt-0.5">
                      💡
                    </span>
                    <span className="text-gray-700">{idea}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}