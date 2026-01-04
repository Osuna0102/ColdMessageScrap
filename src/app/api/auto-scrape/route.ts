import { NextRequest, NextResponse } from 'next/server'
import { autoSearchCompanies } from '@/lib/scrape'
import { db } from '@/lib/db'

export async function POST(request: NextRequest) {
  try {
    const { niche, country = 'Colombia', limit = 20 } = await request.json()
    
    console.log('📥 Auto-scrape request received:', { niche, country, limit })
    
    if (!niche) {
      console.error('❌ Niche is required')
      return NextResponse.json({ error: 'Niche is required' }, { status: 400 })
    }
    
    // Create a scraping session
    const sessionId = `session_${Date.now()}`
    console.log('🆕 Created session:', sessionId)
    
    const session = {
      id: sessionId,
      niche,
      country,
      createdAt: new Date().toISOString(),
      companiesCount: 0,
      userId: 1, // TODO: get from auth
    }
    
    console.log('🔍 Starting automated company search...')
    
    // Start scraping
    const companies = await autoSearchCompanies(niche, country, limit)
    
    console.log(`✅ Search completed. Found ${companies.length} companies`)
    console.log('📊 Companies data:', JSON.stringify(companies, null, 2))
    
    // Add companies to database
    let addedCount = 0
    console.log(`💾 Starting to add companies to database. Current DB has ${db.data.companies.length} companies`)
    
    for (let i = 0; i < companies.length; i++) {
      const company = companies[i]
      console.log(`\n[${i+1}/${companies.length}] Processing company:`, {
        name: company.name,
        website: company.website,
        email: company.email,
        phone: company.phone
      })
      
      // Check if company already exists (check by website OR email)
      const existing = db.data.companies.find(c => {
        const sameWebsite = c.website && company.website && c.website === company.website
        const sameEmail = c.email && company.email && c.email.toLowerCase() === company.email.toLowerCase()
        return sameWebsite || sameEmail
      })
      
      if (existing) {
        console.log(`⏭️  Skipped duplicate (already exists):`, existing.name)
        continue
      }
      
      // Create new company entry
      const newCompany = {
        id: Date.now() + addedCount + Math.floor(Math.random() * 1000),
        name: company.name,
        email: company.email,
        phone: company.phone,
        website: company.website,
        contacted: false,
        userId: 1,
        messages: [],
        createdAt: new Date().toISOString(),
        niche,
        sessionId,
        selectedForEmail: false,
        scrapedAt: new Date().toISOString(),
        country,
      }
      
      console.log(`✅ Adding to database:`, newCompany.name, `(ID: ${newCompany.id})`)
      db.data.companies.push(newCompany)
      addedCount++
    }
    
    console.log(`\n📊 Summary: Added ${addedCount} companies out of ${companies.length} found`)
    
    // Update session with count
    session.companiesCount = addedCount
    db.data.scrapingSessions.push(session)
    
    console.log(`💾 Writing to database... Total companies in DB before write: ${db.data.companies.length}`)
    
    try {
      await db.write()
      console.log(`✅ Database write successful!`)
      console.log(`📊 Final stats: Total companies in DB: ${db.data.companies.length}, Session companies: ${addedCount}`)
    } catch (writeError) {
      console.error(`❌ Database write FAILED:`, writeError)
      throw writeError
    }
    
    return NextResponse.json({ 
      success: true, 
      sessionId,
      companiesFound: companies.length,
      companiesAdded: addedCount,
      message: `Found ${companies.length} companies, added ${addedCount} new ones`
    })
  } catch (error) {
    console.error('❌ Auto-scrape error:', error)
    return NextResponse.json({ 
      error: 'Failed to auto-scrape companies',
      details: error instanceof Error ? error.message : 'Unknown error'
    }, { status: 500 })
  }
}
