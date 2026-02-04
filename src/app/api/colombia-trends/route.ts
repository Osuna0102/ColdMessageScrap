import { NextRequest, NextResponse } from 'next/server'
import { searchTrendingCompanies, analyzeExistingCompanies, TrendingCompany } from '@/lib/trends-scraper'
import { searchLocalTrendingBusinesses } from '@/lib/local-trends-scraper'
import { checkLMStudioStatus } from '@/lib/llm-analyzer'
import { db } from '@/lib/db'

/**
 * POST /api/colombia-trends
 * 
 * Busca empresas en tendencia en Colombia y analiza la calidad de sus sitios web
 * 
 * Body:
 * {
 *   "niche": "restaurantes", // Nicho a buscar
 *   "limit": 20, // Número máximo de empresas
 *   "useLLM": true, // Usar LM Studio para análisis (recomendado)
 *   "analyzeExisting": false // Analizar empresas existentes en la DB
 * }
 */
export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const { niche, limit = 20, useLLM = true, analyzeExisting = false } = body

    if (!niche && !analyzeExisting) {
      return NextResponse.json(
        { error: 'Se requiere el campo "niche" o "analyzeExisting": true' },
        { status: 400 }
      )
    }

    console.log('🚀 Iniciando búsqueda de tendencias en Colombia')
    console.log(`📋 Parámetros: niche=${niche}, limit=${limit}, useLLM=${useLLM}`)

    // Verificar estado de LM Studio si useLLM está habilitado
    if (useLLM) {
      const lmStudioAvailable = await checkLMStudioStatus()
      if (!lmStudioAvailable) {
        console.warn('⚠️  LM Studio no disponible, continuando con análisis básico')
      }
    }

    let companies: TrendingCompany[] = []

    if (analyzeExisting) {
      // Modo: Analizar empresas existentes en la base de datos
      console.log('🔍 Analizando empresas existentes en la base de datos...')
      
      const existingCompanies = db.data.companies
        .filter(c => c.website && !c.contacted)
        .map(c => ({
          name: c.name,
          website: c.website!
        }))

      console.log(`📊 Encontradas ${existingCompanies.length} empresas para analizar`)

      companies = await analyzeExistingCompanies(existingCompanies, useLLM)
    } else {
      // Modo: Buscar nuevas empresas en tendencias
      // Try local scraper first (better for local businesses)
      try {
        companies = await searchLocalTrendingBusinesses(niche, 'cali', limit, useLLM)
      } catch (error) {
        console.log('⚠️ Error con local scraper, intentando scraper general...', error)
        companies = await searchTrendingCompanies(niche, limit, useLLM)
      }
    }

    console.log(`✅ Encontradas ${companies.length} empresas que necesitan rediseño`)

    // Guardar en la base de datos
    let savedCount = 0
    const sessionId = `trends_${Date.now()}`

    for (const company of companies) {
      // Verificar si ya existe
      const exists = db.data.companies.some(
        c => c.website === company.website || c.email === company.email
      )

      if (!exists) {
        const numericIds = db.data.companies
          .map(c => typeof c.id === 'number' ? c.id : 0)
          .filter(id => id > 0)
        
        const newId = numericIds.length > 0 
          ? Math.max(...numericIds) + 1 
          : 1

        db.data.companies.push({
          id: newId,
          name: company.name,
          email: company.email,
          phone: company.phone,
          whatsapp: company.whatsapp,
          website: company.website,
          contacted: false,
          interested: false,
          userId: 1,
          messages: [],
          createdAt: new Date().toISOString(),
          niche: niche || 'Análisis de tendencias',
          sessionId,
          selectedForEmail: false,
          selected: false,
          scrapedAt: new Date().toISOString(),
          country: 'Colombia',
          websiteScore: company.websiteAnalysis?.score,
          needsRedesign: company.websiteAnalysis?.needsRedesign,
          reasons: company.websiteAnalysis?.reasons,
          addedAt: new Date().toISOString()
        })

        savedCount++
      }
    }

    await db.write()

    // Crear sesión de scraping
    db.data.scrapingSessions.push({
      id: sessionId,
      niche: niche || 'Análisis de empresas existentes',
      country: 'Colombia',
      createdAt: new Date().toISOString(),
      companiesCount: savedCount,
      userId: 1
    })

    await db.write()

    console.log(`💾 Guardadas ${savedCount} nuevas empresas en la base de datos`)

    // Preparar respuesta con análisis detallado
    const response = {
      success: true,
      message: `Encontradas ${companies.length} empresas que necesitan rediseño web`,
      sessionId,
      savedCompanies: savedCount,
      stats: {
        totalFound: companies.length,
        newCompanies: savedCount,
        withEmail: companies.filter(c => c.email).length,
        withWhatsApp: companies.filter(c => c.whatsapp).length,
        averageScore: companies.length > 0
          ? Math.round(
              companies.reduce((sum, c) => sum + (c.websiteAnalysis?.score || 0), 0) / companies.length
            )
          : 0
      },
      companies: companies.map(c => ({
        name: c.name,
        website: c.website,
        email: c.email,
        whatsapp: c.whatsapp,
        websiteAnalysis: c.websiteAnalysis,
        score: c.websiteAnalysis?.score,
        needsRedesign: c.websiteAnalysis?.needsRedesign,
        reasons: c.websiteAnalysis?.reasons,
        recommendations: c.websiteAnalysis?.recommendations
      }))
    }

    return NextResponse.json(response)

  } catch (error) {
    console.error('❌ Error en colombia-trends:', error)
    return NextResponse.json(
      { 
        error: 'Error al buscar empresas en tendencia',
        details: error instanceof Error ? error.message : 'Error desconocido'
      },
      { status: 500 }
    )
  }
}

/**
 * GET /api/colombia-trends
 * 
 * Obtiene el estado de LM Studio y configuración
 */
export async function GET(req: NextRequest) {
  try {
    const lmStudioAvailable = await checkLMStudioStatus()

    const config = {
      lmStudioAvailable,
      lmStudioUrl: 'http://localhost:1234',
      googleSearchConfigured: !!(
        process.env.GOOGLE_SEARCH_API_KEY && 
        process.env.GOOGLE_SEARCH_ENGINE_ID
      ),
      recommendations: [] as string[]
    }

    if (!lmStudioAvailable) {
      config.recommendations.push('Inicia LM Studio y carga un modelo (recomendado: Llama 3.2 3B, Phi-3 Mini, o Mistral 7B)')
    }

    if (!config.googleSearchConfigured) {
      config.recommendations.push('Configura GOOGLE_SEARCH_API_KEY y GOOGLE_SEARCH_ENGINE_ID en .env.local')
    }

    return NextResponse.json(config)
  } catch (error) {
    return NextResponse.json(
      { error: 'Error al verificar configuración' },
      { status: 500 }
    )
  }
}
