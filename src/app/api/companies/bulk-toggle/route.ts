import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

export async function POST(request: NextRequest) {
  try {
    const { companyIds, selected } = await request.json()
    
    for (const id of companyIds) {
      const company = db.data.companies.find(c => c.id === id)
      if (company) {
        company.selectedForEmail = selected
      }
    }
    
    await db.write()
    
    return NextResponse.json({ success: true })
  } catch (error) {
    return NextResponse.json({ error: 'Failed to bulk toggle selection' }, { status: 500 })
  }
}
