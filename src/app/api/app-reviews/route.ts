import { NextRequest, NextResponse } from 'next/server'
import { analyzeAppStore } from '@/lib/app-reviews'

export async function POST(request: NextRequest) {
  try {
    const { platform, category, appsLimit = 100, reviewsPerApp = 20 } = await request.json()

    // Limit to maximum 50 apps to prevent server overload
    const limitedAppsLimit = Math.min(appsLimit, 50)

    if (!platform || !category) {
      return NextResponse.json({ error: 'Missing platform or category' }, { status: 400 })
    }

    const validCategories = ['games', 'business', 'social', 'productivity', 'lifestyle', 'entertainment', 'education', 'utilities', 'health', 'finance']

    if (!validCategories.includes(category)) {
      return NextResponse.json({ error: `Invalid category. Valid categories: ${validCategories.join(', ')}` }, { status: 400 })
    }

    const report = await analyzeAppStore(platform, category, limitedAppsLimit, reviewsPerApp)

    return NextResponse.json({
      success: true,
      data: report
    })
  } catch (error) {
    console.error('Error in app-reviews API:', error)
    return NextResponse.json({
      error: 'Failed to analyze app store',
      details: error instanceof Error ? error.message : 'Unknown error'
    }, { status: 500 })
  }
}