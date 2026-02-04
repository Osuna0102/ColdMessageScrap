import axios from 'axios'
import * as cheerio from 'cheerio'
import { analyzeWebsiteWithLLM, WebsiteAnalysis } from './llm-analyzer'
import { extractContactInfo, TrendingCompany } from './trends-scraper'

/**
 * Busca negocios locales pequeños y trending en Colombia
 * Enfocado en empresas NUEVAS o VIEJAS con mala presencia digital
 */

interface NewsSource {
  name: string
  searchUrl: (niche: string) => string
  selector: string
}

// Fuentes de noticias locales en Colombia
const NEWS_SOURCES: NewsSource[] = [
  {
    name: 'El País Cali',
    searchUrl: (niche) => `https://www.google.com/search?q=site:elpais.com.co+"${niche}"+cali+"abrió"+"nuevo"+2025+2026`,
    selector: 'a'
  },
  {
    name: 'El Tiempo',
    searchUrl: (niche) => `https://www.google.com/search?q=site:eltiempo.com+"${niche}"+"nuevo"+"abrió"+"colombia"+2025+2026`,
    selector: 'a'
  },
  {
    name: 'Google Noticias',
    searchUrl: (niche) => `https://www.google.com/search?q="${niche}"+colombia+"abrió"+"nuevo"+"inauguró"+site:.com.co+2025+2026&tbm=nws`,
    selector: 'a'
  }
]

/**
 * Busca negocios en Google Maps (simulado con búsquedas específicas)
 */
async function searchGoogleMapsBusinesses(
  niche: string,
  city: string = 'cali'
): Promise<string[]> {
  const queries = [
    `${niche} ${city} colombia site:google.com/maps`,
    `"${niche}" "${city}" nuevo local`,
    `${niche} emprendimiento ${city} 2025 2026`
  ]

  const urls: string[] = []

  for (const query of queries) {
    try {
      if (!process.env.GOOGLE_SEARCH_API_KEY || !process.env.GOOGLE_SEARCH_ENGINE_ID) {
        continue
      }

      const response = await axios.get('https://www.googleapis.com/customsearch/v1', {
        params: {
          key: process.env.GOOGLE_SEARCH_API_KEY,
          cx: process.env.GOOGLE_SEARCH_ENGINE_ID,
          q: query,
          num: 10,
          gl: 'co',
          lr: 'lang_es'
        }
      })

      if (response.data.items) {
        for (const item of response.data.items) {
          if (item.link && !item.link.includes('google.com/maps')) {
            urls.push(item.link)
          }
        }
      }

      await new Promise(resolve => setTimeout(resolve, 1000))
    } catch (error) {
      console.error(`Error en búsqueda: ${query}`, error instanceof Error ? error.message : 'Unknown')
    }
  }

  return [...new Set(urls)]
}

/**
 * Busca negocios en noticias recientes
 */
async function searchRecentNews(niche: string): Promise<string[]> {
  const urls: string[] = []

  const newsQueries = [
    `"${niche}" nuevo colombia 2025 2026 -directorio -ranking`
  ]

  for (const query of newsQueries) {
    try {
      if (!process.env.GOOGLE_SEARCH_API_KEY || !process.env.GOOGLE_SEARCH_ENGINE_ID) {
        continue
      }

      const response = await axios.get('https://www.googleapis.com/customsearch/v1', {
        params: {
          key: process.env.GOOGLE_SEARCH_API_KEY,
          cx: process.env.GOOGLE_SEARCH_ENGINE_ID,
          q: query,
          num: 10,
          gl: 'co',
          lr: 'lang_es',
          dateRestrict: 'm3' // Últimos 3 meses
        }
      })

      if (response.data.items) {
        for (const item of response.data.items) {
          // Extraer URLs mencionadas en la noticia
          urls.push(item.link)
        }
      }

      await new Promise(resolve => setTimeout(resolve, 2000))
    } catch (error) {
      if (axios.isAxiosError(error) && error.response?.status === 429) {
        console.log(`❌ Error 429 en búsqueda de noticias - esperando`)
        await new Promise(resolve => setTimeout(resolve, 30000))
      } else {
        console.error(`Error en búsqueda de noticias: ${query}`, error instanceof Error ? error.message : 'Unknown')
      }
    }
  }

  return [...new Set(urls)]
}

/**
 * Extrae nombres de negocios mencionados en una página de noticias
 */
async function extractBusinessesFromNews(newsUrl: string): Promise<string[]> {
  try {
    const { data } = await axios.get(newsUrl, {
      timeout: 10000,
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
      }
    })

    const $ = cheerio.load(data)
    const text = $('article, .content, .article-body, main').text()

    // Buscar patrones como "restaurante X", "tienda Y", etc.
    const businessPatterns = [
      /(?:llamad[oa]|nombrad[oa]|conocid[oa] como|se llama)\s+"?([A-ZÁÉÍÓÚ][a-záéíóúñ\s]+)"?/gi,
      /[""']([A-ZÁÉÍÓÚ][a-záéíóúñ\s]{3,40})[""']/g,
      /(?:local|negocio|emprendimiento|restaurante|tienda|bar|café)\s+([A-ZÁÉÍÓÚ][a-záéíóúñ\s]+)/gi
    ]

    const businesses: string[] = []
    for (const pattern of businessPatterns) {
      const matches = text.matchAll(pattern)
      for (const match of matches) {
        if (match[1] && match[1].length > 3 && match[1].length < 50) {
          businesses.push(match[1].trim())
        }
      }
    }

    return [...new Set(businesses)]
  } catch (error) {
    return []
  }
}

/**
 * Verifica si un negocio es realmente pequeño y local
 */
function isSmallLocalBusiness(name: string, website: string, html: string): boolean {
  const nameLC = name.toLowerCase()
  const websiteLC = website.toLowerCase()
  const htmlLC = html.toLowerCase()

  // Cadenas grandes a excluir
  const bigChains = [
    'mcdonald', 'burger king', 'subway', 'domino', 'pizza hut',
    'starbucks', 'juan valdez', 'oma', 'presto', 'frisby',
    'kokoriko', 'el corral', 'crepes & waffles', 'archies',
    'teriyaki', 'wok', 'il forno', 'la pizza nostra',
    'exito', 'carrefour', 'alkosto', 'makro', 'jumbo',
    'homecenter', 'falabella', 'olimpica', 'd1', 'ara',
    'rappi', 'uber', 'didi', 'beat', 'cabify',
    'bancolombia', 'davivienda', 'banco de bogota', 'bbva',
    'avianca', 'latam', 'wingo', 'viva air',
    'claro', 'movistar', 'tigo', 'wom', 'virgin mobile',
    'coca-cola', 'pepsi', 'postobon', 'bavaria', 'aguila'
  ]

  if (bigChains.some(chain => nameLC.includes(chain) || websiteLC.includes(chain))) {
    return false
  }

  // Señales de negocio local pequeño
  const localSignals = [
    /\d{10}/.test(html), // Número de teléfono colombiano
    html.includes('whatsapp'),
    html.includes('cali') || html.includes('bogotá') || html.includes('medellín'),
    html.length < 100000, // Sitios pequeños
    !html.includes('franchise') && !html.includes('franquicia'),
    !html.includes('sucursales') || html.match(/sucursal(es)?/gi)?.length === 1
  ]

  const localScore = localSignals.filter(Boolean).length
  return localScore >= 3
}

/**
 * Función principal: Buscar negocios locales trending
 */
export async function searchLocalTrendingBusinesses(
  niche: string,
  city: string = 'cali',
  limit: number = 25,
  useLLM: boolean = true
): Promise<TrendingCompany[]> {
  console.log(`🔥 Buscando negocios locales trending: ${niche} en ${city} (límite: ${limit})`)
  
  const results: TrendingCompany[] = []
  const processedUrls = new Set<string>()

  try {
    // 1. Buscar en noticias recientes
    console.log('📰 Buscando en noticias recientes...')
    const newsUrls = await searchRecentNews(niche)
    console.log(`✅ Encontradas ${newsUrls.length} noticias relevantes`)

    // 2. Buscar negocios mencionados en las noticias
    const businessNames: string[] = []
    for (const newsUrl of newsUrls.slice(0, 10)) {
      const names = await extractBusinessesFromNews(newsUrl)
      businessNames.push(...names)
      await new Promise(resolve => setTimeout(resolve, 500))
    }

    console.log(`✅ Extraídos ${businessNames.length} nombres de negocios de noticias`)

    // 3. Buscar en Google Maps / búsquedas locales (DESHABILITADO - requiere Places API)
    console.log('🗺️  Omitiendo búsqueda en Google Maps (requiere Places API habilitado)')
    const mapUrls: string[] = []

    // 4. Buscar directamente con queries ultra-específicas (REDUCIDO)
    const ultraSpecificQueries = [
      `"${niche}" ${city} contacto telefono 2025 2026`
    ]

    const allUrls: string[] = [...mapUrls]

    for (const query of ultraSpecificQueries) {
      if (results.length >= limit) break

      try {
        if (!process.env.GOOGLE_SEARCH_API_KEY || !process.env.GOOGLE_SEARCH_ENGINE_ID) {
          continue
        }

        console.log(`🔍 Query: "${query}"`)

        const response = await axios.get('https://www.googleapis.com/customsearch/v1', {
          params: {
            key: process.env.GOOGLE_SEARCH_API_KEY,
            cx: process.env.GOOGLE_SEARCH_ENGINE_ID,
            q: query,
            num: 10,
            gl: 'co',
            lr: 'lang_es'
          }
        })

        if (response.data.items) {
          for (const item of response.data.items) {
            allUrls.push(item.link)
          }
        }

        await new Promise(resolve => setTimeout(resolve, 2000))
      } catch (error) {
        if (axios.isAxiosError(error) && error.response?.status === 429) {
          console.log(`❌ Error 429 en query - esperando antes de continuar`)
          await new Promise(resolve => setTimeout(resolve, 30000)) // Esperar 30 segundos
        } else {
          console.error(`Error en query: ${query}`, error instanceof Error ? error.message : 'Unknown')
        }
      }
    }

    // 5. Procesar todas las URLs encontradas
    console.log(`📊 Procesando ${allUrls.length} URLs únicas...`)

    for (const url of [...new Set(allUrls)]) {
      if (results.length >= limit) break
      if (processedUrls.has(url)) continue
      processedUrls.add(url)

      // Filtrar URLs no deseadas
      const skipDomains = [
        'facebook.com', 'linkedin.com', 'instagram.com',
        'youtube.com', 'twitter.com', 'wikipedia.org',
        'mercadolibre', 'amazon', 'olx', 'clasificados',
        'eltiempo.com', 'elpais.com.co', 'semana.com',
        'portafolio.co', 'dinero.com'
      ]

      const skipPatterns = ['/blog/', '/noticias/', '/news/', '/ranking/', '/directorio/', '/top-', '/mejores-']

      if (skipDomains.some(d => url.includes(d)) ||
          skipPatterns.some(p => url.includes(p))) {
        continue
      }

      console.log(`📥 Analizando: ${url}`)

      try {
        // Extraer información de contacto
        const contactInfo = await extractContactInfo(url)

        if (!contactInfo.html) {
          console.log(`⚠️  No se pudo extraer HTML`)
          continue
        }

        // Verificar que sea negocio pequeño y local
        const $ = cheerio.load(contactInfo.html)
        let name = $('title').text().trim().split('|')[0].split('-')[0].trim()
        if (!name || name.length < 3) {
          name = new URL(url).hostname.replace('www.', '').split('.')[0]
          name = name.charAt(0).toUpperCase() + name.slice(1)
        }

        if (!isSmallLocalBusiness(name, url, contactInfo.html)) {
          console.log(`⏭️  No es negocio local pequeño: ${name}`)
          continue
        }

        // Analizar con LLM
        let websiteAnalysis: WebsiteAnalysis | undefined
        if (useLLM) {
          try {
            websiteAnalysis = await analyzeWebsiteWithLLM(contactInfo.html, url)
          } catch (error) {
            console.log(`⚠️  Error en análisis LLM, continuando...`)
          }
        }

        // Criterio más permisivo: incluir si tiene contacto Y (no tiene web O necesita rediseño)
        const hasContact = !!(contactInfo.email || contactInfo.whatsapp || contactInfo.phone)
        const needsWeb = !websiteAnalysis || websiteAnalysis.needsRedesign || websiteAnalysis.score > 40

        if (hasContact && needsWeb) {
          const company: TrendingCompany = {
            name,
            website: url,
            email: contactInfo.email,
            phone: contactInfo.phone,
            whatsapp: contactInfo.whatsapp,
            websiteAnalysis,
            isSmallBusiness: true
          }

          results.push(company)
          console.log(`✅ Negocio agregado: ${company.name} (Score: ${websiteAnalysis?.score || 'Sin web'}/100)`)
        } else {
          console.log(`⏭️  Descartado: ${!hasContact ? 'sin contacto' : 'web moderna'}`)
        }

        await new Promise(resolve => setTimeout(resolve, 1500))
      } catch (error) {
        console.error(`❌ Error procesando ${url}:`, error instanceof Error ? error.message : 'Unknown')
      }
    }

    console.log(`🎉 Búsqueda completada: ${results.length} negocios locales encontrados`)
    return results

  } catch (error) {
    console.error('❌ Error en búsqueda de negocios locales:', error)
    return results
  }
}
