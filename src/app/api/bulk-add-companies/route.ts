import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

export async function POST(request: NextRequest) {
  const { companies } = await request.json() // array of { name, website, email }
  const newCompanies = companies.map((c: any) => ({
    id: Date.now() + Math.random(),
    name: c.name,
    email: c.email,
    website: c.website,
    contacted: false,
    interested: null,
    userId: 1,
    messages: [],
    createdAt: new Date().toISOString(),
  }))
  db.data.companies.push(...newCompanies)
  await db.write()
  return NextResponse.json(newCompanies)
}