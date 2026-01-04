import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { sendEmail } from '@/lib/email'

export async function POST(request: NextRequest) {
  try {
    const { subject, text, testWebsites } = await request.json()
    
    // Get only selected companies with emails
    const selectedCompanies = db.data.companies.filter(c => c.selectedForEmail && c.email && !c.contacted)
    
    if (selectedCompanies.length === 0) {
      return NextResponse.json({ 
        error: 'No selected companies with emails found' 
      }, { status: 400 })
    }
    
    let sentCount = 0
    let failedCount = 0
    
    for (const company of selectedCompanies) {
      try {
        // Personalize email content
        const personalizedText = text
          .replace(/{company}/g, company.name)
          .replace(/{niche}/g, company.niche || 'su industria')
          .replace(/{website}/g, company.website || 'su empresa')
        
        // Add test websites section if provided
        let finalText = personalizedText
        if (testWebsites && testWebsites.length > 0) {
          finalText += '\n\nEjemplos de nuestro trabajo:\n'
          testWebsites.forEach((site: string, index: number) => {
            finalText += `${index + 1}. ${site}\n`
          })
        }
        
        await sendEmail(company.email!, subject, finalText)
        
        company.contacted = true
        sentCount++
        
        // Add message to company history
        const message = {
          id: Date.now() + Math.random(),
          type: 'email',
          content: finalText,
          sentAt: new Date().toISOString(),
          userId: 1,
          companyId: company.id,
        }
        db.data.messages.push(message)
        company.messages.push(message)
        
        // Small delay to avoid rate limiting
        await new Promise(resolve => setTimeout(resolve, 1000))
      } catch (error) {
        console.error(`Failed to send email to ${company.email}:`, error)
        failedCount++
      }
    }
    
    await db.write()
    
    return NextResponse.json({ 
      success: true, 
      sent: sentCount, 
      failed: failedCount,
      message: `Sent ${sentCount} emails successfully, ${failedCount} failed`
    })
  } catch (error) {
    console.error('Send emails error:', error)
    return NextResponse.json({ 
      error: 'Failed to send emails',
      details: error instanceof Error ? error.message : 'Unknown error'
    }, { status: 500 })
  }
}