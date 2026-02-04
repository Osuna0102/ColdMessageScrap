import axios from 'axios'
import * as cheerio from 'cheerio'
import { analyzeWebsiteWithLLM, WebsiteAnalysis } from './llm-analyzer'

export interface TrendingCompany {
  name: string
  website: string
  email?: string
  phone?: string
  whatsapp?: string
  description?: string
  searchVolume?: string
  websiteAnalysis?: WebsiteAnalysis
  isSmallBusiness: boolean
  googleMapsData?: {
    placeId: string
    rating: number
    totalReviews: number
    address: string
    recentReviewsCount: number
  }
}

/**
 * Lista de empresas grandes a excluir
 */
const BIG_COMPANIES_BLACKLIST = [
  'amazon', 'google', 'facebook', 'meta', 'microsoft', 'apple',
  'netflix', 'uber', 'rappi', 'mercadolibre', 'mercadolibre',
  'alibaba', 'samsung', 'sony', 'nike', 'adidas', 'coca-cola',
  'pepsi', 'mcdonalds', 'burger king', 'walmart', 'carrefour',
  'exito', 'jumbo', 'falabella', 'homecenter', 'bancolombia',
  'davivienda', 'banco de bogota', 'avianca', 'latam', 'easyfly',
  'claro', 'movistar', 'tigo', 'wom', 'epm', 'codensa',
  'gas natural', 'ecopetrol', 'cemex', 'argos', 'corona',
  'postobon', 'bavaria', 'nutresa', 'alpina'
]

/**
 * Verifica si una empresa es considerada "grande"
 */
function isBigCompany(name: string, website: string): boolean {
  const nameLC = name.toLowerCase()
  const websiteLC = website.toLowerCase()
  
  return BIG_COMPANIES_BLACKLIST.some(company => 
    nameLC.includes(company) || websiteLC.includes(company)
  )
}

/**
 * Extrae datos de contacto de una página web
 */
export async function extractContactInfo(website: string): Promise<{
  email?: string
  phone?: string
  whatsapp?: string
  html: string
}> {
  try {
    console.log(`📞 Extrayendo contactos de: ${website}`)
    
    const { data } = await axios.get(website, {
      timeout: 15000,
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
      }
    })

    const $ = cheerio.load(data)
    const text = $.text()
    const html = data

    // Extraer email
    const emailRegex = /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b/g
    const emails = text.match(emailRegex)
    const validEmails = emails?.filter(email => {
      const lower = email.toLowerCase()
      return !lower.includes('example.com') &&
             !lower.includes('test.com') &&
             !lower.includes('sentry.io') &&
             !lower.includes('wixpress.com') &&
             !lower.includes('@w.org')
    })

    // Extraer teléfono colombiano
    const phoneRegex = /(?:\+?57)?[\s-]?3\d{9}|\(\d{1,3}\)[\s-]?\d{3}[\s-]?\d{4}/g
    const phones = text.match(phoneRegex)

    // Buscar WhatsApp específicamente
    let whatsapp: string | undefined
    const whatsappMatch = text.match(/whatsapp[^\d]*(\+?57[\s-]?3\d{9})/i)
    if (whatsappMatch) {
      whatsapp = whatsappMatch[1].replace(/[\s-]/g, '')
    } else if (phones && phones.length > 0) {
      // Si encontramos un celular colombiano (inicia con 3), asumimos que puede ser WhatsApp
      const cellphone = phones.find(p => p.includes('3'))
      if (cellphone) {
        whatsapp = cellphone.replace(/[\s-()]/g, '')
      }
    }

    // También buscar links de WhatsApp
    const waLink = $('a[href*="wa.me"], a[href*="whatsapp"], a[href*="api.whatsapp"]').attr('href')
    if (waLink) {
      const waMatch = waLink.match(/(\d{10,15})/)
      if (waMatch) {
        whatsapp = '+' + waMatch[1]
      }
    }

    console.log(`✅ Contactos encontrados - Email: ${!!validEmails?.[0]}, WhatsApp: ${!!whatsapp}`)

    return {
      email: validEmails?.[0],
      phone: phones?.[0],
      whatsapp,
      html
    }
  } catch (error) {
    console.error(`❌ Error extrayendo contactos:`, error instanceof Error ? error.message : 'Unknown')
    return { html: '' }
  }
}

/**
 * Busca empresas en tendencias de búsqueda en Colombia
 * Usa Google Trends o Google Search para encontrar empresas populares pequeñas
 */
export async function searchTrendingCompanies(
  niche: string,
  limit: number = 20,
  useLLM: boolean = true
): Promise<TrendingCompany[]> {
  console.log(`🔥 Buscando empresas en tendencia: ${niche} (límite: ${limit})`)
  
  const results: TrendingCompany[] = []

  // Queries específicas para encontrar empresas pequeñas locales
  const searchQueries = [
    `"${niche}" cali contacto telefono -facebook -instagram -airbnb -booking -directorio`,
    `"${niche}" cali whatsapp email -blog -ranking -noticias`,
    `"${niche}" cali "somos" "ofrecemos" contacto -plataforma`,
    `negocio "${niche}" cali telefono direccion -clasificados`
  ]

  try {
    for (const query of searchQueries) {
      if (results.length >= limit) break

      console.log(`🔍 Buscando: "${query}"`)

      // Usar Google Custom Search API
      if (process.env.GOOGLE_SEARCH_API_KEY && process.env.GOOGLE_SEARCH_ENGINE_ID) {
        try {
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
              if (results.length >= limit) break

              const url = item.link
              const title = item.title || ''
              const snippet = item.snippet || ''

              // Filtrar sitios no deseados
              const skipDomains = [
                // Redes sociales
                'facebook.com', 'linkedin.com', 'instagram.com',
                'youtube.com', 'twitter.com', 'tiktok.com', 'pinterest.com',
                
                // Plataformas de terceros
                'airbnb.com', 'booking.com', 'tripadvisor', 'redbus.co',
                'rappi.com', 'uber.com', 'didi.com', 'ifood.com',
                'pedidosya.com', 'domicilios.com', 'tugo.com.co',
                
                // Directorios y marketplaces
                'mercadolibre', 'amazon', 'olx', 'clasificados',
                'paginasamarillas', 'guiadelaprovincia', 'infoisinfo',
                'tupagina.com.co', 'acertus.com.co',
                
                // Sitios de info general
                'wikipedia.org', 'wikidata.org', 'datos.gov.co',
                
                // Medios de comunicación
                'eltiempo.com', 'elpais.com.co', 'semana.com',
                'portafolio.co', 'dinero.com', 'elespectador.com',
                'caracoltv.com', 'rcnradio.com', 'wradio.com.co',
                
                // Plataformas corporativas grandes
                'siigo.com', 'alegra.com', 'bind.com.co',
                'treinta.co', 'shopify.com', 'wix.com',
                'wordpress.com', 'blogger.com',
                
                // Delivery y agregadores
                'deli.com.co', 'cosechasexpress.com',
                'happycity.com.co', 'elmejorlocal.com.co'
              ]

              const skipPatterns = [
                '/blog/', '/noticias/', '/news/', '/ranking/', '/directorio/',
                '/posts/', '/articulo/', '/article/',
                '/pasajes-de-bus/', '/hoteles/', '/alojamiento/',
                '-a-', // buses: "cali-a-medellin"
                '/guia/', '/listado/', '/top-'
              ]

              if (skipDomains.some(d => url.includes(d)) ||
                  skipPatterns.some(p => url.includes(p))) {
                console.log(`⏭️  Saltando: ${url}`)
                continue
              }

              // Validar que sea un dominio propio (no subpágina de plataforma)
              try {
                const urlObj = new URL(url)
                const hostname = urlObj.hostname.toLowerCase()
                
                // Excluir subdominios de plataformas
                const platformSubdomains = [
                  '.facebook.com', '.instagram.com', '.linkedin.com',
                  '.blogspot.com', '.wordpress.com', '.wixsite.com',
                  '.shopify.com', '.mercadoshops.com'
                ]
                
                if (platformSubdomains.some(p => hostname.endsWith(p))) {
                  console.log(`⏭️  Saltando plataforma: ${hostname}`)
                  continue
                }

                // Validar que tenga un dominio razonable (mínimo 4 caracteres antes del .com/.co)
                const domainParts = hostname.replace('www.', '').split('.')
                if (domainParts[0] && domainParts[0].length < 4) {
                  console.log(`⏭️  Dominio muy corto: ${hostname}`)
                  continue
                }
              } catch (e) {
                console.log(`⚠️  URL inválida: ${url}`)
                continue
              }

              // Verificar que no sea empresa grande
              if (isBigCompany(title, url)) {
                console.log(`⏭️  Saltando empresa grande: ${title}`)
                continue
              }

              console.log(`📥 Procesando: ${url}`)

              // Extraer información de contacto
              const contactInfo = await extractContactInfo(url)

              if (!contactInfo.html) {
                console.log(`⚠️  No se pudo extraer HTML de ${url}`)
                continue
              }

              // Analizar calidad del sitio web con LLM
              let websiteAnalysis: WebsiteAnalysis | undefined
              if (useLLM) {
                websiteAnalysis = await analyzeWebsiteWithLLM(contactInfo.html, url)
              }

              // Solo incluir si tiene contacto Y necesita rediseño
              if ((contactInfo.email || contactInfo.whatsapp) &&
                  (!useLLM || (websiteAnalysis && websiteAnalysis.needsRedesign))) {
                
                // Extraer nombre de la empresa
                const $ = cheerio.load(contactInfo.html)
                let name = $('title').text().trim().split('|')[0].split('-')[0].trim()
                if (!name || name.length < 3) {
                  name = new URL(url).hostname.replace('www.', '').split('.')[0]
                  name = name.charAt(0).toUpperCase() + name.slice(1)
                }

                const company: TrendingCompany = {
                  name,
                  website: url,
                  email: contactInfo.email,
                  phone: contactInfo.phone,
                  whatsapp: contactInfo.whatsapp,
                  description: snippet.substring(0, 200),
                  websiteAnalysis,
                  isSmallBusiness: true
                }

                results.push(company)
                console.log(`✅ Empresa agregada: ${company.name} (Score: ${websiteAnalysis?.score || 'N/A'})`)
              } else {
                console.log(`⏭️  Descartada (sin contacto o no necesita rediseño)`)
              }

              // Delay para evitar rate limiting
              await new Promise(resolve => setTimeout(resolve, 1000))
            }
          }
        } catch (error) {
          console.error('❌ Error en Google Search:', error instanceof Error ? error.message : 'Unknown')
        }
      } else {
        console.error('❌ Google Search API keys no configuradas')
        console.log('💡 Configura GOOGLE_SEARCH_API_KEY y GOOGLE_SEARCH_ENGINE_ID en .env.local')
        break
      }

      // Delay entre queries
      await new Promise(resolve => setTimeout(resolve, 2000))
    }

    console.log(`🎉 Búsqueda completada: ${results.length} empresas encontradas`)
    return results

  } catch (error) {
    console.error('❌ Error en búsqueda de tendencias:', error)
    return results
  }
}

/**
 * Analiza una lista de empresas existentes y determina cuáles necesitan rediseño
 */
export async function analyzeExistingCompanies(
  companies: Array<{ name: string; website: string }>,
  useLLM: boolean = true
): Promise<TrendingCompany[]> {
  console.log(`🔍 Analizando ${companies.length} empresas existentes...`)
  
  const results: TrendingCompany[] = []

  for (const company of companies) {
    try {
      console.log(`📊 Analizando: ${company.name}`)

      // Verificar que no sea empresa grande
      if (isBigCompany(company.name, company.website)) {
        console.log(`⏭️  Saltando empresa grande: ${company.name}`)
        continue
      }

      const contactInfo = await extractContactInfo(company.website)
      
      if (!contactInfo.html) continue

      let websiteAnalysis: WebsiteAnalysis | undefined
      if (useLLM) {
        websiteAnalysis = await analyzeWebsiteWithLLM(contactInfo.html, company.website)
      }

      // Solo incluir si necesita rediseño
      if (!useLLM || (websiteAnalysis && websiteAnalysis.needsRedesign)) {
        results.push({
          name: company.name,
          website: company.website,
          email: contactInfo.email,
          phone: contactInfo.phone,
          whatsapp: contactInfo.whatsapp,
          websiteAnalysis,
          isSmallBusiness: true
        })

        console.log(`✅ ${company.name} necesita rediseño (Score: ${websiteAnalysis?.score})`)
      } else {
        console.log(`⏭️  ${company.name} tiene sitio web moderno`)
      }

      await new Promise(resolve => setTimeout(resolve, 1000))
    } catch (error) {
      console.error(`❌ Error analizando ${company.name}:`, error)
    }
  }

  return results
}
