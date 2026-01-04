import { NextRequest, NextResponse } from 'next/server'
import { scrapeEmail } from '@/lib/scrape'

export async function POST(request: NextRequest) {
  const { websites } = await request.json() // array of strings
  const results = await Promise.all(
    websites.map(async (website: string) => ({
      website,
      ...await scrapeEmail(website)
    }))
  )
  return NextResponse.json(results)
}