import { NextRequest, NextResponse } from 'next/server'
import { scrapeEmail } from '@/lib/scrape'

export async function POST(request: NextRequest) {
  const { website } = await request.json()
  const result = await scrapeEmail(website)
  return NextResponse.json(result)
}