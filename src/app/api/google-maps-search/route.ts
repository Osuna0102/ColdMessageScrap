import { NextResponse } from 'next/server'
import { searchLocalBusinessesFromMaps } from '@/lib/google-maps-scraper'
import { db } from '@/lib/db'
import fs from 'fs'
import path from 'path'

const REQUEST_COUNTER_FILE = path.join(process.cwd(), 'places-api-requests-counter.json')
const MAX_API_REQUESTS = 950 // HARD CAP

function loadRequestCounter() {
  try {
    if (fs.existsSync(REQUEST_COUNTER_FILE)) {
      const data = JSON.parse(fs.readFileSync(REQUEST_COUNTER_FILE, 'utf-8'))
      return data
    }
  } catch (error) {
    console.log('⚠️  No se pudo cargar contador de requests')
  }
  return { count: 0, resetDate: new Date().toISOString().split('T')[0] }
}

export async function POST(request: Request) {
  try {
    const body = await request.json()
    const { 
      niche, 
      city = 'cali',
      limit = 25
    } = body

    if (!niche) {
      return NextResponse.json(
        { error: 'Se requiere el parámetro "niche"' },
        { status: 400 }
      )
    }

    // 🚨 VERIFICAR HARD CAP ANTES DE PROCESAR 🚨
    const counter = loadRequestCounter()
    if (counter.count >= MAX_API_REQUESTS) {
      console.error(`🚨 HARD CAP REACHED: ${counter.count}/${MAX_API_REQUESTS}`)
      return NextResponse.json(
        { 
          error: `HARD CAP REACHED: Se alcanzó el límite de ${MAX_API_REQUESTS} requests. Usado: ${counter.count}/${MAX_API_REQUESTS}`,
          requestsUsed: counter.count,
          maxRequests: MAX_API_REQUESTS
        },
        { status: 429 }
      )
    }

    // Verificar que existe la API key
    if (!process.env.GOOGLE_PLACES_API_KEY && !process.env.GOOGLE_SEARCH_API_KEY) {
      return NextResponse.json(
        { error: 'GOOGLE_PLACES_API_KEY no configurada en variables de entorno' },
        { status: 500 }
      )
    }

    console.log(`🗺️  Iniciando búsqueda en Google Maps: ${niche} en ${city}`)

    // Buscar negocios desde Google Maps (LLM siempre habilitado)
    const companies = await searchLocalBusinessesFromMaps(
      niche,
      city,
      limit
    )

    // Guardar en la base de datos
    let savedCount = 0
    for (const company of companies) {
      try {
        // Verificar si ya existe
        const existing = db.data.companies.find(
          c => c.website === company.website || c.name === company.name
        )

        if (!existing) {
          db.data.companies.push({
            id: `maps-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
            name: company.name,
            website: company.website,
            email: company.email,
            phone: company.phone,
            whatsapp: company.whatsapp,
            websiteScore: company.websiteAnalysis?.score,
            needsRedesign: company.websiteAnalysis?.needsRedesign,
            reasons: company.websiteAnalysis?.reasons,
            addedAt: new Date().toISOString(),
            selected: false,
            googleMapsData: company.googleMapsData
          })
          savedCount++
        }
      } catch (error) {
        console.error(`Error guardando ${company.name}:`, error)
      }
    }

    // Guardar cambios
    if (savedCount > 0) {
      await db.write()
    }

    console.log(`✅ ${companies.length} empresas encontradas, ${savedCount} nuevas guardadas`)

    return NextResponse.json({
      success: true,
      companies,
      savedCompanies: savedCount,
      source: 'google-maps'
    })

  } catch (error) {
    console.error('Error en búsqueda de Google Maps:', error)
    
    return NextResponse.json(
      { 
        error: error instanceof Error ? error.message : 'Error desconocido',
        source: 'google-maps'
      },
      { status: 500 }
    )
  }
}
