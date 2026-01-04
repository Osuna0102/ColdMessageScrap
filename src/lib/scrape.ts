import axios from 'axios'
import * as cheerio from 'cheerio'

export async function scrapeEmail(website: string): Promise<{ email: string | null; name: string | null }> {
  try {
    const { data } = await axios.get(website, { timeout: 10000 })
    const $ = cheerio.load(data)
    const text = $.text()
    const emailRegex = /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b/g
    const emails = text.match(emailRegex)
    const title = $('title').text().trim() || null
    return { email: emails ? emails[0] : null, name: title }
  } catch (error) {
    return { email: null, name: null }
  }
}

export interface ScrapedCompany {
  name: string;
  website: string;
  email?: string;
  phone?: string;
  description?: string;
}

export async function scrapeCompanyDetails(website: string): Promise<ScrapedCompany | null> {
  try {
    console.log(`🔍 Scraping: ${website}`)
    const { data } = await axios.get(website, { timeout: 10000, headers: {
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
    }})
    const $ = cheerio.load(data)
    const text = $.text()
    
    // Extract email - be more careful to avoid encoded/malformed emails
    const emailRegex = /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b/g
    const emails = text.match(emailRegex)
    
    // Filter out common non-business emails
    const validEmails = emails?.filter(email => {
      const lower = email.toLowerCase()
      return !lower.includes('sentry.io') && 
             !lower.includes('example.com') &&
             !lower.includes('test.com') &&
             !lower.includes('tylertech.com') &&
             !lower.includes('u003e') // HTML entity issues
    })
    
    // Extract phone (Colombian format) - clean up better
    const phoneRegex = /(?:\+?57)?[\s-]?\d{3}[\s-]?\d{3}[\s-]?\d{4}/g
    const phones = text.match(phoneRegex)
    const cleanPhone = phones && phones.length > 0 ? phones[0].trim().replace(/\s+/g, ' ') : undefined
    
    // Extract company name - clean it up significantly
    let name = $('title').text().trim() || 
               $('h1').first().text().trim() ||
               $('[class*="company"]').first().text().trim() ||
               'Unknown Company'
    
    // Clean up company name
    name = name
      .split('|')[0] // Take only first part before |
      .split('-')[0] // Take only first part before -
      .trim()
      .replace(/\s+/g, ' ') // Normalize spaces
      .substring(0, 80) // Limit length
    
    // If name is too generic or contains keywords, try to get from domain
    const genericNames = ['home', 'inicio', 'bienvenido', 'welcome']
    if (name.length < 3 || genericNames.some(g => name.toLowerCase().includes(g))) {
      const domain = new URL(website).hostname.replace('www.', '').split('.')[0]
      name = domain.charAt(0).toUpperCase() + domain.slice(1)
    }
    
    // Extract meta description
    const description = $('meta[name="description"]').attr('content') || 
                       $('meta[property="og:description"]').attr('content') || 
                       ''
    
    const result = {
      name,
      website,
      email: validEmails && validEmails.length > 0 ? validEmails[0] : undefined,
      phone: cleanPhone,
      description: description.substring(0, 200)
    }
    
    console.log(`✅ Scraped ${website}:`, { 
      name: result.name, 
      hasEmail: !!result.email, 
      hasPhone: !!result.phone 
    })
    
    return result
  } catch (error) {
    console.error(`❌ Failed to scrape ${website}:`, error instanceof Error ? error.message : 'Unknown error')
    return null
  }
}

export async function autoSearchCompanies(niche: string, country: string = 'Colombia', limit: number = 20): Promise<ScrapedCompany[]> {
  const results: ScrapedCompany[] = []
  
  console.log(`🚀 Starting auto-search for: ${niche} in ${country} (limit: ${limit})`)
  
  // Build search queries - more specific to find actual businesses
  const searchQueries = [
    `${niche} ${country} contacto email -blog -noticias -ranking -top -listado -guia`,
    `${niche} en ${country} servicio -wikipedia -blog`,
    `empresas ${niche} ${country} contacto -directorio`,
  ]
  
  console.log('📝 Search queries:', searchQueries)
  
  // Keywords to avoid - these indicate non-business sites
  const avoidKeywords = [
    'blog', 'noticias', 'news', 'ranking', 'top 10', 'listado',
    'directorio', 'guía', 'como abrir', 'vale la pena',
    'datos abiertos', 'wikipedia', 'datos.gov', 'article',
    'post', 'guia', 'tips', 'consejos', 'tutorial'
  ]
  
  try {
    // Use SerpAPI (requires API key) or Google Custom Search API
    // For demo purposes, we'll use a combination of techniques
    
    for (const query of searchQueries) {
      if (results.length >= limit) break
      
      console.log(`🔎 Searching: "${query}"`)
      
      // Option 1: Use Google Custom Search API (you need to set GOOGLE_SEARCH_API_KEY and GOOGLE_SEARCH_ENGINE_ID)
      if (process.env.GOOGLE_SEARCH_API_KEY && process.env.GOOGLE_SEARCH_ENGINE_ID) {
        try {
          console.log('📡 Using Google Custom Search API...')
          const response = await axios.get('https://www.googleapis.com/customsearch/v1', {
            params: {
              key: process.env.GOOGLE_SEARCH_API_KEY,
              cx: process.env.GOOGLE_SEARCH_ENGINE_ID,
              q: query,
              num: 10,
              gl: 'co', // Colombia
              lr: 'lang_es'
            }
          })
          
          console.log(`✅ Google returned ${response.data.items?.length || 0} results`)
          
          if (response.data.items) {
            for (const item of response.data.items) {
              if (results.length >= limit) break
              
              const url = item.link
              
              // Skip social media and common non-business sites
              const skipDomains = [
                'facebook.com', 'linkedin.com', 'instagram.com', 'youtube.com',
                'twitter.com', 'tiktok.com', 'pinterest.com',
                'wikipedia.org', 'datos.gov.co', 'treinta.co/blog',
                'mercadolibre', 'amazon', 'ebay', 'olx'
              ]
              
              // Skip if URL contains blog/news keywords
              const skipPatterns = ['/blog/', '/noticias/', '/news/', '/articulo/', '/guia/', '/ranking/']
              
              if (!url || 
                  skipDomains.some(domain => url.includes(domain)) ||
                  skipPatterns.some(pattern => url.includes(pattern))) {
                console.log(`⏭️  Skipping (social media/blog): ${url}`)
                continue
              }
              
              // Check if title/snippet suggests it's a blog or directory
              const title = item.title || ''
              const snippet = item.snippet || ''
              const combinedText = (title + ' ' + snippet).toLowerCase()
              
              if (avoidKeywords.some(keyword => combinedText.includes(keyword))) {
                console.log(`⏭️  Skipping (blog/directory content): ${title}`)
                continue
              }
              
              console.log(`📥 Processing: ${url}`)
              
              // Try to scrape company details
              const companyDetails = await scrapeCompanyDetails(url)
              
              if (companyDetails) {
                // Add company even without email for better debugging
                // but prefer ones with emails
                if (companyDetails.email) {
                  console.log(`✅ Added company with email: ${companyDetails.name}`)
                  results.push(companyDetails)
                } else {
                  console.log(`⚠️  Company found but no email: ${companyDetails.name} - ${url}`)
                  // Still add it so we can see what was found
                  results.push(companyDetails)
                }
              } else {
                console.log(`⚠️  Skipped (scraping failed): ${url}`)
              }
              
              // Small delay to avoid rate limiting
              await new Promise(resolve => setTimeout(resolve, 500))
            }
          }
        } catch (error) {
          console.error('❌ Google Search API error:', error instanceof Error ? error.message : 'Unknown error')
        }
      }
      
      // Option 2: Use Bing Search API as fallback (requires BING_SEARCH_API_KEY)
      if (results.length < limit && process.env.BING_SEARCH_API_KEY) {
        try {
          console.log('📡 Using Bing Search API as fallback...')
          const response = await axios.get('https://api.bing.microsoft.com/v7.0/search', {
            headers: {
              'Ocp-Apim-Subscription-Key': process.env.BING_SEARCH_API_KEY
            },
            params: {
              q: query,
              count: 10,
              mkt: 'es-CO',
              safeSearch: 'Moderate'
            }
          })
          
          console.log(`✅ Bing returned ${response.data.webPages?.value?.length || 0} results`)
          
          if (response.data.webPages && response.data.webPages.value) {
            for (const item of response.data.webPages.value) {
              if (results.length >= limit) break
              
              const url = item.url
              
              // Skip social media and common non-business sites
              const skipDomains = [
                'facebook.com', 'linkedin.com', 'instagram.com', 'youtube.com',
                'twitter.com', 'tiktok.com', 'pinterest.com',
                'wikipedia.org', 'datos.gov.co', 'treinta.co/blog',
                'mercadolibre', 'amazon', 'ebay', 'olx'
              ]
              
              const skipPatterns = ['/blog/', '/noticias/', '/news/', '/articulo/', '/guia/', '/ranking/']
              
              if (!url || 
                  skipDomains.some(domain => url.includes(domain)) ||
                  skipPatterns.some(pattern => url.includes(pattern))) {
                console.log(`⏭️  Skipping: ${url}`)
                continue
              }
              
              // Check if title suggests it's a blog or directory
              const name = item.name || ''
              if (avoidKeywords.some(keyword => name.toLowerCase().includes(keyword))) {
                console.log(`⏭️  Skipping (blog/directory): ${name}`)
                continue
              }
              
              console.log(`📥 Processing: ${url}`)
              
              const companyDetails = await scrapeCompanyDetails(url)
              
              if (companyDetails) {
                if (companyDetails.email) {
                  console.log(`✅ Added company with email: ${companyDetails.name}`)
                  results.push(companyDetails)
                } else {
                  console.log(`⚠️  Company found but no email: ${companyDetails.name} - ${url}`)
                  results.push(companyDetails)
                }
              } else {
                console.log(`⚠️  Skipped (scraping failed): ${url}`)
              }
              
              await new Promise(resolve => setTimeout(resolve, 500))
            }
          }
        } catch (error) {
          console.error('❌ Bing Search API error:', error instanceof Error ? error.message : 'Unknown error')
        }
      }
    }
    
    console.log(`🎉 Auto-search completed! Found ${results.length} companies with emails`)
    return results
  } catch (error) {
    console.error('❌ Auto search error:', error)
    return results
  }
}