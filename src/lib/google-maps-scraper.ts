import axios from 'axios'
import * as cheerio from 'cheerio'
import { analyzeWebsiteWithLLM, WebsiteAnalysis } from './llm-analyzer'
import { TrendingCompany } from './trends-scraper'

/**
 * Google Maps / Places API Scraper
 * Busca negocios locales activos con reviews recientes
 */

export interface PlacesSearchParams {
  query: string
  location: string
  radius?: number
  minRating?: number
  minReviews?: number
  openNow?: boolean
}

export interface PlaceDetails {
  placeId: string
  name: string
  address: string
  phone?: string
  website?: string
  rating: number
  totalReviews: number
  priceLevel?: number
  isOpen?: boolean
  businessStatus: string
  types: string[]
  recentReviews?: Array<{
    text: string
    rating: number
    time: number
  }>
}

/**
 * Busca negocios usando Google Places API (New - Text Search)
 */
export async function searchPlaces(
  params: PlacesSearchParams
): Promise<PlaceDetails[]> {
  const apiKey = process.env.GOOGLE_PLACES_API_KEY || process.env.GOOGLE_SEARCH_API_KEY
  
  if (!apiKey) {
    console.error('❌ GOOGLE_PLACES_API_KEY no configurada')
    return []
  }

  try {
    console.log(`🗺️  Buscando en Google Places: "${params.query}" en ${params.location}`)
    
    // New Places API endpoint
    const searchUrl = 'https://places.googleapis.com/v1/places:searchText'
    const response = await axios.post(searchUrl, {
      textQuery: `${params.query} ${params.location}`,
      languageCode: 'es',
      regionCode: 'co',
      pageSize: 20
    }, {
      headers: {
        'Content-Type': 'application/json',
        'X-Goog-Api-Key': apiKey,
        'X-Goog-FieldMask': 'places.id,places.displayName,places.formattedAddress,places.nationalPhoneNumber,places.internationalPhoneNumber,places.websiteUri,places.rating,places.userRatingCount,places.businessStatus,places.types,places.reviews'
      }
    })

    const places = response.data.places || []
    console.log(`✅ Encontrados ${places.length} lugares`)

    // Convert to PlaceDetails format
    const placeDetails: PlaceDetails[] = []
    
    for (const place of places) {
      // Filtrar por criterios
      const rating = place.rating || 0
      const hasRating = rating >= (params.minRating || 0)
      const hasReviews = (place.userRatingCount || 0) >= (params.minReviews || 1)
      const isActive = place.businessStatus === 'OPERATIONAL'
      
      if (!hasRating || !hasReviews || !isActive) {
        continue
      }

      // Extraer reviews recientes
      const threeMonthsAgo = Date.now() / 1000 - (90 * 24 * 60 * 60)
      const recentReviews = (place.reviews || [])
        .filter((r: any) => r.publishTime && new Date(r.publishTime).getTime() / 1000 >= threeMonthsAgo)
        .slice(0, 5)
        .map((r: any) => ({
          text: r.text?.text || '',
          rating: r.rating || 0,
          time: new Date(r.publishTime).getTime() / 1000
        }))

      placeDetails.push({
        placeId: place.id,
        name: place.displayName?.text || '',
        address: place.formattedAddress || '',
        phone: place.nationalPhoneNumber || place.internationalPhoneNumber,
        website: place.websiteUri,
        rating: place.rating || 0,
        totalReviews: place.userRatingCount || 0,
        isOpen: true, // New API doesn't return this in basic query
        businessStatus: place.businessStatus || 'OPERATIONAL',
        types: place.types || [],
        recentReviews
      })
    }

    console.log(`✅ ${placeDetails.length} lugares después de filtros`)
    return placeDetails

  } catch (error) {
    if (axios.isAxiosError(error)) {
      if (error.response?.status === 429) {
        console.error('❌ Rate limit alcanzado en Places API')
      } else if (error.response?.status === 400) {
        console.error('❌ Error en Places API:', error.response.data?.error?.message || error.message)
      } else {
        console.error('❌ Error en búsqueda de Places:', error.message)
      }
    } else {
      console.error('❌ Error en búsqueda de Places:', error instanceof Error ? error.message : 'Unknown')
    }
    return []
  }
}

/**
 * Busca negocios usando Nearby Search (New API)
 */
export async function searchNearbyPlaces(
  latitude: number,
  longitude: number,
  type: string,
  radius: number = 5000
): Promise<PlaceDetails[]> {
  const apiKey = process.env.GOOGLE_PLACES_API_KEY || process.env.GOOGLE_SEARCH_API_KEY
  
  if (!apiKey) {
    console.error('❌ GOOGLE_PLACES_API_KEY no configurada')
    return []
  }

  try {
    console.log(`🗺️  Buscando lugares cercanos (${type}) en radio ${radius}m`)
    
    // New Nearby Search API endpoint
    const searchUrl = 'https://places.googleapis.com/v1/places:searchNearby'
    const response = await axios.post(searchUrl, {
      includedTypes: [type],
      locationRestriction: {
        circle: {
          center: {
            latitude,
            longitude
          },
          radius
        }
      },
      languageCode: 'es',
      regionCode: 'co',
      maxResultCount: 20
    }, {
      headers: {
        'Content-Type': 'application/json',
        'X-Goog-Api-Key': apiKey,
        'X-Goog-FieldMask': 'places.id,places.displayName,places.formattedAddress,places.nationalPhoneNumber,places.internationalPhoneNumber,places.websiteUri,places.rating,places.userRatingCount,places.businessStatus,places.types'
      }
    })

    const places = response.data.places || []
    console.log(`✅ Encontrados ${places.length} lugares cercanos`)

    // Convert to PlaceDetails format
    const placeDetails: PlaceDetails[] = places.map((place: any) => ({
      placeId: place.id,
      name: place.displayName?.text || '',
      address: place.formattedAddress || '',
      phone: place.nationalPhoneNumber || place.internationalPhoneNumber,
      website: place.websiteUri,
      rating: place.rating || 0,
      totalReviews: place.userRatingCount || 0,
      isOpen: true,
      businessStatus: place.businessStatus || 'OPERATIONAL',
      types: place.types || [],
      recentReviews: []
    }))

    return placeDetails

  } catch (error) {
    console.error('❌ Error en búsqueda nearby:', error instanceof Error ? error.message : 'Unknown')
    return []
  }
}

/**
 * Filtra lugares que son negocios pequeños y locales
 */
export function filterSmallBusinesses(places: PlaceDetails[]): PlaceDetails[] {
  return places.filter(place => {
    // Excluir cadenas grandes y tipos de lugares no deseados
    const excludeTypes = [
      'bank', 'atm', 'hospital', 'police', 'post_office',
      'gas_station', 'parking', 'car_rental', 'airport',
      'bus_station', 'subway_station', 'train_station',
      'school', 'university', 'government'
    ]

    const excludeNames = [
      'mcdonald', 'burger king', 'subway', 'domino', 'starbucks',
      'bancolombia', 'davivienda', 'banco', 'avianca', 'latam',
      'claro', 'movistar', 'tigo', 'exito', 'carrefour'
    ]

    // Verificar tipos
    const hasExcludedType = place.types.some(type => excludeTypes.includes(type))
    if (hasExcludedType) return false

    // Verificar nombre
    const nameLower = place.name.toLowerCase()
    const hasExcludedName = excludeNames.some(excluded => nameLower.includes(excluded))
    if (hasExcludedName) return false

    // Debe tener reviews recientes (últimos 3 meses)
    const hasRecentReviews = place.recentReviews && place.recentReviews.length > 0
    
    // Preferir negocios con pocos reviews (más pequeños/nuevos)
    const isSmall = place.totalReviews < 500

    return hasRecentReviews && isSmall
  })
}

/**
 * Convierte PlaceDetails a TrendingCompany
 * LLM está SIEMPRE habilitado para analizar websites
 * Estrategia: Incluir MÁS negocios en vez de menos (no perder clientes potenciales)
 */
export async function convertToTrendingCompany(
  place: PlaceDetails
): Promise<TrendingCompany | null> {
  try {
    console.log(`📊 Analizando: ${place.name}`)

    // Extraer WhatsApp del teléfono si es colombiano
    let whatsapp: string | undefined
    if (place.phone) {
      // Formato: +57 2 1234567 o +57 312 3456789
      const phoneDigits = place.phone.replace(/\D/g, '')
      if (phoneDigits.startsWith('57') && phoneDigits.length >= 10) {
        whatsapp = phoneDigits
      }
    }

    let websiteAnalysis: WebsiteAnalysis | undefined

    // Si tiene website, SIEMPRE analizarla con LLM
    if (place.website) {
      try {
        const { data: html } = await axios.get(place.website, {
          timeout: 10000,
          headers: {
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
          }
        })

        websiteAnalysis = await analyzeWebsiteWithLLM(html, place.website)
        console.log(`   📊 Score: ${websiteAnalysis.score}/100 - Necesita rediseño: ${websiteAnalysis.needsRedesign ? 'Sí' : 'No'}`)
      } catch (error) {
        console.log(`   ⚠️  No se pudo analizar website - INCLUYENDO de todos modos (mejor tener más que menos)`)
        // Si falla el análisis, asumir que podría necesitar rediseño
        websiteAnalysis = {
          score: 50,
          hasWebsite: true,
          isModern: false,
          needsRedesign: true,
          reasons: ['No se pudo analizar - verificar manualmente'],
          recommendations: []
        }
      }
    }

    // 🎯 ESTRATEGIA: Incluir MÁS en vez de menos (no perder clientes potenciales)
    // Incluir si: NO tiene website O tiene website que necesita rediseño
    // Solo descartar si tiene website moderna confirmada
    const shouldInclude = !place.website || (websiteAnalysis?.needsRedesign ?? true)
    
    if (!shouldInclude) {
      console.log(`   ⏭️  Descartado: ya tiene web moderna (score ${websiteAnalysis?.score}/100)`)
      return null
    }
    
    if (!place.website) {
      console.log(`   ✅ SIN WEBSITE - Cliente potencial perfecto!`)
    } else if (websiteAnalysis?.needsRedesign) {
      console.log(`   ✅ WEBSITE ANTIGUA - Necesita rediseño (score ${websiteAnalysis.score}/100)`)
    }

    // Buscar email en la website si existe
    let email: string | undefined
    if (place.website) {
      try {
        const { data: html } = await axios.get(place.website, {
          timeout: 10000,
          headers: {
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
          }
        })

        const $ = cheerio.load(html)
        const text = $.text()
        const emailMatch = text.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g)
        if (emailMatch) {
          email = emailMatch[0]
        }
      } catch (error) {
        // Ignorar errores - no es crítico tener email
      }
    }

    // 🎯 CREAR COMPANY AUNQUE NO TENGA EMAIL/PHONE
    // El usuario prefiere tener MÁS resultados para no perder clientes potenciales
    // Pueden tener dirección física, teléfono de Google Maps, etc.
    const company: TrendingCompany = {
      name: place.name,
      website: place.website || '',
      email,
      phone: place.phone,
      whatsapp,
      websiteAnalysis,
      isSmallBusiness: true,
      googleMapsData: {
        placeId: place.placeId,
        rating: place.rating,
        totalReviews: place.totalReviews,
        address: place.address,
        recentReviewsCount: place.recentReviews?.length || 0
      }
    }

    // Mostrar qué info de contacto tenemos
    const contactInfo = []
    if (email) contactInfo.push('📧 Email')
    if (whatsapp) contactInfo.push('💬 WhatsApp')
    if (place.phone) contactInfo.push('📞 Teléfono')
    if (place.address) contactInfo.push('📍 Dirección')
    
    if (contactInfo.length > 0) {
      console.log(`   📞 Contacto: ${contactInfo.join(', ')}`)
    } else {
      console.log(`   ⚠️  Sin contacto directo - pero tiene dirección en Maps`)
    }

    console.log(`   ✅ Negocio agregado a la lista`)
    return company

  } catch (error) {
    console.error(`Error convirtiendo lugar ${place.name}:`, error instanceof Error ? error.message : 'Unknown')
    return null
  }
}

/**
 * Función principal: Buscar negocios desde Google Maps
 * LLM siempre habilitado - filtra solo negocios sin web o con web antigua
 * Incluye TODOS los negocios potenciales (incluso sin email/phone) para no perder clientes
 */
export async function searchLocalBusinessesFromMaps(
  niche: string,
  city: string = 'cali',
  limit: number = 25
): Promise<TrendingCompany[]> {
  console.log(`🗺️  Buscando negocios en Google Maps: ${niche} en ${city}`)
  
  const results: TrendingCompany[] = []

  try {
    // 1. Buscar lugares
    const places = await searchPlaces({
      query: niche,
      location: city,
      minRating: 3.5,
      minReviews: 1,
      openNow: false
    })

    if (places.length === 0) {
      console.log('⚠️  No se encontraron lugares')
      return []
    }

    // 2. Filtrar negocios pequeños
    const smallBusinesses = filterSmallBusinesses(places)
    console.log(`✅ ${smallBusinesses.length} negocios pequeños/locales encontrados`)

    // 3. Convertir y analizar cada uno (LLM siempre habilitado)
    for (const place of smallBusinesses.slice(0, limit)) {
      try {
        const company = await convertToTrendingCompany(place)
        if (company) {
          results.push(company)
        }

        // Delay entre análisis
        await new Promise(resolve => setTimeout(resolve, 2000))

        if (results.length >= limit) {
          break
        }
      } catch (error) {
        console.error(`Error procesando ${place.name}:`, error instanceof Error ? error.message : 'Unknown')
      }
    }

    console.log(`🎉 ${results.length} negocios encontrados desde Google Maps`)
    return results

  } catch (error) {
    console.error('❌ Error en búsqueda de Google Maps:', error instanceof Error ? error.message : 'Unknown')
    return results
  }
}

// Coordenadas de ciudades principales de Colombia
export const COLOMBIA_CITIES = {
  'cali': { lat: 3.4516, lng: -76.5320 },
  'bogota': { lat: 4.7110, lng: -74.0721 },
  'bogotá': { lat: 4.7110, lng: -74.0721 },
  'medellin': { lat: 6.2442, lng: -75.5812 },
  'medellín': { lat: 6.2442, lng: -75.5812 },
  'barranquilla': { lat: 10.9685, lng: -74.7813 },
  'cartagena': { lat: 10.3910, lng: -75.4794 },
  'bucaramanga': { lat: 7.1254, lng: -73.1198 },
  'pereira': { lat: 4.8133, lng: -75.6961 },
  'manizales': { lat: 5.0689, lng: -75.5174 }
}
