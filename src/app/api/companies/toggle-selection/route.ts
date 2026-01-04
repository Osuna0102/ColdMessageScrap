import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

export async function POST(request: NextRequest) {
  try {
    const { companyId } = await request.json()
    
    const company = db.data.companies.find(c => c.id === companyId)
    if (!company) {
      return NextResponse.json({ error: 'Company not found' }, { status: 404 })
    }
    
    company.selectedForEmail = !company.selectedForEmail
    await db.write()
    
    return NextResponse.json({ success: true, selectedForEmail: company.selectedForEmail })
  } catch (error) {
    return NextResponse.json({ error: 'Failed to toggle selection' }, { status: 500 })
  }
}
