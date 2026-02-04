import store from 'app-store-scraper'
import gplay from 'google-play-scraper'

export interface Review {
  id: string
  userName: string
  userUrl?: string
  version?: string
  score: number
  title: string
  text: string
  url?: string
  date: string
}

export interface AppReviews {
  appName: string
  platform: 'apple' | 'google'
  reviews: Review[]
  totalReviews: number
}

export interface PainPoint {
  keyword: string
  frequency: number
  exampleReviews: string[]
}

export interface StoreAnalysisReport {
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

export interface AppOpportunity {
  idea: string
  painPointsAddressed: string[]
  potentialMarketSize: string
  difficulty: 'Low' | 'Medium' | 'High'
  description: string
}

// Companies to avoid (major tech giants that indie devs can't compete with)
const MAJOR_COMPANY_BLACKLIST = [
  'google', 'microsoft', 'apple', 'amazon', 'facebook', 'meta', 'instagram',
  'whatsapp', 'twitter', 'tiktok', 'snapchat', 'linkedin', 'netflix', 'spotify',
  'uber', 'airbnb', 'paypal', 'stripe', 'adobe', 'salesforce', 'oracle',
  'ibm', 'intel', 'nvidia', 'amd', 'cisco', 'dell', 'hp', 'lenovo'
]

// Keywords that indicate pain points
const PAIN_POINT_KEYWORDS = [
  'bug', 'crash', 'slow', 'freeze', 'error', 'broken', 'terrible', 'worst',
  'horrible', 'awful', 'sucks', 'hate', 'annoying', 'frustrating', 'useless',
  'waste', 'disappointed', 'regret', 'uninstall', 'delete', 'remove',
  'problem', 'issue', 'fail', 'not working', 'doesn\'t work', 'can\'t',
  'unable', 'impossible', 'stuck', 'lag', 'delay', 'buffering', 'loading'
]

function isMajorCompany(appName: string): boolean {
  const lowerName = appName.toLowerCase()

  // Check for exact company names or common variations
  return MAJOR_COMPANY_BLACKLIST.some(company => {
    // Check for company name as standalone word
    const companyRegex = new RegExp(`\\b${company}\\b`, 'i')
    if (companyRegex.test(lowerName)) return true

    // Check for company name at start or end
    if (lowerName.startsWith(company + ' ') ||
        lowerName.endsWith(' ' + company) ||
        lowerName.includes(' ' + company + ' ')) return true

    return false
  }) ||
  // Additional specific app name checks
  lowerName.includes('gmail') ||
  lowerName.includes('google drive') ||
  lowerName.includes('google docs') ||
  lowerName.includes('microsoft outlook') ||
  lowerName.includes('microsoft authenticator') ||
  lowerName.includes('link to windows') ||
  lowerName.includes('chatgpt') ||
  lowerName.includes('grok') ||
  lowerName.includes('gemini')
}

export async function scrapeAppleReviews(appId: string, limit: number = 100): Promise<AppReviews> {
  try {
    const reviews: any[] = await store.reviews({
      id: appId,
      sort: store.sort.RECENT,
      page: 1,
      country: 'us'
    })

    const formattedReviews: Review[] = reviews.map((review: any) => ({
      id: review.id || '',
      userName: review.userName || '',
      userUrl: review.userUrl || '',
      version: review.version || '',
      score: review.score || 0,
      title: review.title || '',
      text: review.text || '',
      url: review.url || '',
      date: review.date || new Date().toISOString()
    }))

    return {
      appName: reviews[0]?.appName || 'Unknown App',
      platform: 'apple',
      reviews: formattedReviews.slice(0, limit),
      totalReviews: formattedReviews.length
    }
  } catch (error) {
    console.error('Error scraping Apple reviews:', error)
    throw new Error('Failed to scrape Apple App Store reviews')
  }
}

export async function scrapeGoogleReviews(appId: string, limit: number = 100): Promise<AppReviews> {
  try {
    const result: any = await gplay.reviews({
      appId: appId,
      sort: gplay.sort.NEWEST,
      num: limit,
      lang: 'en',
      country: 'us'
    })

    const reviews = result.data || []
    const formattedReviews: Review[] = reviews.map((review: any) => ({
      id: review.id || '',
      userName: review.userName || '',
      userUrl: review.userUrl || '',
      version: review.version || '',
      score: review.score || 0,
      title: review.title || '',
      text: review.text || '',
      url: review.url || '',
      date: review.date || new Date().toISOString()
    }))

    return {
      appName: reviews[0]?.appName || 'Unknown App',
      platform: 'google',
      reviews: formattedReviews,
      totalReviews: formattedReviews.length
    }
  } catch (error) {
    console.error('Error scraping Google reviews:', error)
    throw new Error('Failed to scrape Google Play Store reviews')
  }
}

export async function getTopApps(platform: 'apple' | 'google', category: string, limit: number = 100): Promise<any[]> {
  console.log(`🔍 Getting top apps for ${platform}, category: ${category}, limit: ${limit}`)
  try {
    let apps: any[] = []

    if (platform === 'apple') {
      // For Apple, we'll use the top free/paid apps RSS feeds
      const categoryMap: { [key: string]: string } = {
        'games': '6014',
        'business': '6000',
        'social': '6005',
        'productivity': '6007',
        'lifestyle': '6012',
        'entertainment': '6016',
        'education': '6017',
        'utilities': '6002',
        'health': '6013',
        'finance': '6015'
      }

      const genreId = categoryMap[category.toLowerCase()] || '36' // Overall top apps
      const response = await fetch(`https://itunes.apple.com/rss/topfreeapplications/limit=${limit * 3}/genre=${genreId}/json`)
      const data = await response.json()
      apps = data.feed.entry.map((entry: any) => ({
        id: entry.id.attributes['im:id'],
        name: entry['im:name'].label,
        category: category
      }))
    } else {
      // For Google Play, use the google-play-scraper
      const categoryMap: { [key: string]: string } = {
        'games': 'GAME',
        'business': 'BUSINESS',
        'social': 'SOCIAL',
        'productivity': 'PRODUCTIVITY',
        'lifestyle': 'LIFESTYLE_AND_ADULT',
        'entertainment': 'ENTERTAINMENT',
        'education': 'EDUCATION',
        'utilities': 'TOOLS',
        'health': 'HEALTH_AND_FITNESS',
        'finance': 'FINANCE'
      }

      const collection = gplay.collection[
        category === 'games' ? 'TOP_FREE_GAMES' :
        category === 'business' ? 'TOP_FREE_BUSINESS' :
        'TOP_FREE'
      ] || gplay.collection.TOP_FREE

      try {
        apps = await gplay.list({
          collection: collection,
          category: categoryMap[category.toLowerCase()] || undefined,
          num: limit * 3, // Get more to account for filtering
          country: 'us',
          lang: 'en'
        })
      } catch (gplayError) {
        console.error('Google Play scraper error:', gplayError)
        throw new Error(`Google Play Store API error: ${gplayError.message}`)
      }

      apps = apps.map((app: any) => ({
        id: app.appId,
        name: app.title,
        category: category
      }))
    }

    // Filter out major companies and duplicates
    const seen = new Set<string>()
    const filteredApps = apps
      .filter(app => {
        const appKey = `${app.id}-${app.name}`
        if (seen.has(appKey)) return false
        seen.add(appKey)

        const isMajor = isMajorCompany(app.name)
        if (isMajor) {
          console.log(`🚫 Filtering out major company app: ${app.name}`)
        }
        return !isMajor
      })
      .slice(0, limit) // Take only the requested limit after filtering

    console.log(`📱 Found ${filteredApps.length} indie apps (filtered from ${apps.length} total)`)
    return filteredApps

  } catch (error) {
    console.error('Error getting top apps:', error)
    throw new Error(`Failed to get top apps for ${platform}`)
  }
}

export async function analyzeAppStore(platform: 'apple' | 'google', category: string, appsLimit: number = 100, reviewsPerApp: number = 20): Promise<StoreAnalysisReport> {
  try {
    console.log(`🔍 Analyzing ${platform} App Store - ${category} category`)

    // Get top apps (now filtered for indie apps only)
    const topApps = await getTopApps(platform, category, appsLimit)
    console.log(`📱 Found ${topApps.length} indie apps`)

    if (topApps.length === 0) {
      throw new Error(`No indie apps found for category: ${category} on ${platform}. This might be because all top apps are from major companies, or the category has limited indie presence. Try a different category like 'games', 'business', or 'utilities'.`)
    }

    const allReviews: Review[] = []
    const analyzedApps: any[] = []
    const globalPainPoints = new Map<string, { count: number; reviews: string[]; apps: string[] }>()

    // Simple session cache to avoid re-analyzing same apps
    const sessionCache = new Set<string>()

    // Analyze each app
    for (const app of topApps) {
      const cacheKey = `${platform}-${app.id}`
      if (sessionCache.has(cacheKey)) {
        console.log(`⏭️ Skipping ${app.name} (already analyzed in this session)`)
        continue
      }

      try {
        console.log(`📊 Analyzing ${app.name} (${app.id})`)

        let reviewsData: AppReviews
        try {
          if (platform === 'apple') {
            reviewsData = await scrapeAppleReviews(app.id, reviewsPerApp)
          } else {
            reviewsData = await scrapeGoogleReviews(app.id, reviewsPerApp)
          }
        } catch (scrapeError) {
          console.error(`❌ Failed to scrape reviews for ${app.name}:`, scrapeError)
          continue // Skip this app and continue with others
        }

        if (reviewsData.reviews.length === 0) continue

        sessionCache.add(cacheKey)
        allReviews.push(...reviewsData.reviews)
        analyzedApps.push({
          appId: app.id,
          appName: app.name,
          rating: reviewsData.reviews.reduce((sum, r) => sum + r.score, 0) / reviewsData.reviews.length,
          reviewCount: reviewsData.reviews.length,
          topPainPoints: []
        })

        // Analyze pain points for this app
        const appPainPoints = new Map<string, number>()
        reviewsData.reviews.forEach(review => {
          if (review.score <= 3) {
            const text = `${review.title} ${review.text}`.toLowerCase()
            PAIN_POINT_KEYWORDS.forEach(keyword => {
              if (text.includes(keyword)) {
                appPainPoints.set(keyword, (appPainPoints.get(keyword) || 0) + 1)

                // Add to global pain points
                if (!globalPainPoints.has(keyword)) {
                  globalPainPoints.set(keyword, { count: 0, reviews: [], apps: [] })
                }
                const globalEntry = globalPainPoints.get(keyword)!
                globalEntry.count++
                if (globalEntry.reviews.length < 5) {
                  globalEntry.reviews.push(review.text.substring(0, 100) + '...')
                }
                if (!globalEntry.apps.includes(app.name)) {
                  globalEntry.apps.push(app.name)
                }
              }
            })
          }
        })

        // Store top pain points for this app
        const appIndex = analyzedApps.length - 1
        analyzedApps[appIndex].topPainPoints = Array.from(appPainPoints.entries())
          .sort((a, b) => b[1] - a[1])
          .slice(0, 3)
          .map(([keyword]) => keyword)

      } catch (error) {
        console.error(`Error analyzing app ${app.name}:`, error)
        continue
      }
    }

    // Calculate overall metrics
    const totalReviewsAnalyzed = allReviews.length
    const overallAverageRating = allReviews.length > 0 ?
      allReviews.reduce((sum, r) => sum + r.score, 0) / allReviews.length : 0

    // Convert global pain points to PainPoint array
    const topPainPoints: PainPoint[] = Array.from(globalPainPoints.entries())
      .map(([keyword, data]) => ({
        keyword,
        frequency: data.count,
        exampleReviews: data.reviews
      }))
      .sort((a, b) => b.frequency - a.frequency)
      .slice(0, 15)

    const commonComplaints = topPainPoints.slice(0, 8).map(p => p.keyword)

    // Generate improvement ideas and app opportunities
    const improvementIdeas = generateImprovementIdeas(commonComplaints)
    const appOpportunities = generateAppOpportunities(commonComplaints, category)

    const summary = `Analyzed ${analyzedApps.length} top ${category} apps on ${platform} with ${totalReviewsAnalyzed} total reviews. ` +
      `Overall average rating: ${overallAverageRating.toFixed(1)}. ` +
      `Top pain points: ${commonComplaints.slice(0, 5).join(', ')}. ` +
      `Found ${appOpportunities.length} potential app opportunities.`

    return {
      platform,
      category,
      totalAppsAnalyzed: analyzedApps.length,
      totalReviewsAnalyzed,
      overallAverageRating,
      topPainPoints,
      commonComplaints,
      improvementIdeas,
      appOpportunities,
      summary,
      analyzedApps
    }

  } catch (error) {
    console.error('Error analyzing app store:', error)
    throw new Error('Failed to analyze app store')
  }
}

function generateImprovementIdeas(complaints: string[]): string[] {
  const ideas: string[] = []

  complaints.forEach(complaint => {
    switch (complaint) {
      case 'bug':
      case 'crash':
        ideas.push('Implement better error handling and crash reporting')
        ideas.push('Add automatic bug fixes and updates')
        break
      case 'slow':
      case 'lag':
        ideas.push('Optimize performance with caching and lazy loading')
        ideas.push('Implement offline functionality')
        break
      case 'freeze':
        ideas.push('Add progress indicators and background processing')
        break
      case 'error':
        ideas.push('Improve user feedback and error messages')
        break
      case 'broken':
        ideas.push('Add comprehensive testing and quality assurance')
        break
      default:
        ideas.push(`Address ${complaint} issues with better UX design`)
    }
  })

  return [...new Set(ideas)] // Remove duplicates
}

function generateAppOpportunities(complaints: string[], category: string): AppOpportunity[] {
  const opportunities: AppOpportunity[] = []

  // Generate completely NEW app ideas based on pain points, not improvements to existing apps
  complaints.forEach(complaint => {
    switch (complaint) {
      case 'bug':
      case 'crash':
        opportunities.push({
          idea: 'Self-Healing App Ecosystem',
          painPointsAddressed: ['bug', 'crash', 'error'],
          potentialMarketSize: 'High',
          difficulty: 'High',
          description: 'Create an AI-powered platform that automatically detects and fixes bugs across all user apps, learning from crashes to prevent future issues. A "digital immune system" for mobile apps.'
        })
        break
      case 'slow':
      case 'lag':
        opportunities.push({
          idea: 'Predictive App Pre-Loader',
          painPointsAddressed: ['slow', 'lag', 'loading'],
          potentialMarketSize: 'High',
          difficulty: 'High',
          description: 'Build an app that uses AI to predict what apps users will open next and pre-loads them in the background, eliminating loading times entirely.'
        })
        break
      case 'ads':
        opportunities.push({
          idea: 'Attention Economy Reversal Platform',
          painPointsAddressed: ['ads', 'annoying'],
          potentialMarketSize: 'High',
          difficulty: 'Medium',
          description: 'Create a platform where users get paid for their attention instead of giving it away. Apps pay users micro-payments for viewing content, reversing the current ad model.'
        })
        break
      case 'battery':
        opportunities.push({
          idea: 'Energy Harvesting Mobile OS',
          painPointsAddressed: ['battery', 'drain'],
          potentialMarketSize: 'Medium',
          difficulty: 'High',
          description: 'Develop a mobile operating system that harvests energy from user movements, screen light, and environmental sources to extend battery life indefinitely.'
        })
        break
      case 'privacy':
        opportunities.push({
          idea: 'Personal Data Ownership Network',
          painPointsAddressed: ['privacy', 'data'],
          potentialMarketSize: 'High',
          difficulty: 'High',
          description: 'Build a blockchain-based network where users own and control their personal data, earning cryptocurrency when companies want to use their information.'
        })
        break
      case 'complicated':
      case 'confusing':
        opportunities.push({
          idea: 'Universal App Simplifier',
          painPointsAddressed: ['complicated', 'confusing', 'difficult'],
          potentialMarketSize: 'High',
          difficulty: 'Medium',
          description: 'Create an overlay app that simplifies any mobile interface with AI-powered explanations, guided tours, and customizable simplicity modes for complex apps.'
        })
        break
      case 'horrible':
      case 'terrible':
        opportunities.push({
          idea: 'App Quality Certification Platform',
          painPointsAddressed: ['horrible', 'terrible', 'useless'],
          potentialMarketSize: 'Medium',
          difficulty: 'Medium',
          description: 'Launch a certification service that independently tests and rates app quality, with a marketplace for only certified, high-quality applications.'
        })
        break
      case 'uninstall':
        opportunities.push({
          idea: 'App Relationship Counselor',
          painPointsAddressed: ['uninstall', 'delete', 'annoying'],
          potentialMarketSize: 'Medium',
          difficulty: 'Low',
          description: 'Build an app that helps users identify which apps they actually need vs. want, with usage analytics and personalized recommendations for app relationships.'
        })
        break
    }
  })

  // Add revolutionary category-specific NEW ideas
  switch (category.toLowerCase()) {
    case 'social':
      opportunities.push({
        idea: 'Emotion-Based Social Network',
        painPointsAddressed: ['addictive', 'time', 'algorithm'],
        potentialMarketSize: 'High',
        difficulty: 'High',
        description: 'Create a social platform where connections are formed based on emotional compatibility detected through voice analysis, not superficial likes and follows.'
      })
      break
    case 'productivity':
      opportunities.push({
        idea: 'Dream Integration Productivity Tool',
        painPointsAddressed: ['overwhelming', 'complicated', 'time'],
        potentialMarketSize: 'High',
        difficulty: 'High',
        description: 'Build an app that records and analyzes dreams to generate personalized productivity insights, creative ideas, and problem-solving solutions during sleep.'
      })
      break
    case 'games':
      opportunities.push({
        idea: 'Real-World Skill Gaming Platform',
        painPointsAddressed: ['time', 'addictive', 'paywall'],
        potentialMarketSize: 'High',
        difficulty: 'Medium',
        description: 'Develop a gaming platform where players earn real-world skills (coding, cooking, languages) through gameplay, with tangible benefits beyond entertainment.'
      })
      break
    case 'business':
      opportunities.push({
        idea: 'Holographic Business Meeting Space',
        painPointsAddressed: ['complicated', 'time', 'communication'],
        potentialMarketSize: 'High',
        difficulty: 'High',
        description: 'Create an AR/VR platform for business meetings where participants appear as holograms, with real-time translation, gesture recognition, and virtual whiteboards.'
      })
      break
    case 'health':
      opportunities.push({
        idea: 'Microbiome Personalization Engine',
        painPointsAddressed: ['privacy', 'complicated', 'data'],
        potentialMarketSize: 'High',
        difficulty: 'High',
        description: 'Build an app that analyzes gut microbiome data to provide hyper-personalized health recommendations, from diet to medication responses.'
      })
      break
    case 'finance':
      opportunities.push({
        idea: 'Emotional Finance Advisor',
        painPointsAddressed: ['stress', 'complicated', 'fear'],
        potentialMarketSize: 'High',
        difficulty: 'Medium',
        description: 'Create an AI financial advisor that considers emotional states, risk tolerance, and behavioral psychology to make better investment decisions.'
      })
      break
  }

  // Add some universal revolutionary ideas
  opportunities.push({
    idea: 'Time Travel Social Memory App',
    painPointsAddressed: ['time', 'memory', 'connection'],
    potentialMarketSize: 'High',
    difficulty: 'High',
    description: 'Build an app that lets users record messages for their future selves or loved ones, with AI that knows when to deliver them at the perfect moment.'
  })

  opportunities.push({
    idea: 'Consciousness Expansion Gaming',
    painPointsAddressed: ['addictive', 'time', 'mindfulness'],
    potentialMarketSize: 'Medium',
    difficulty: 'High',
    description: 'Create games that expand consciousness through meditation, lucid dreaming training, and cognitive enhancement exercises disguised as entertainment.'
  })

  return [...new Set(opportunities)] // Remove duplicates
}