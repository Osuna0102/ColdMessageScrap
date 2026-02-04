/**
 * Script controlado: 200 requests para probar la API
 * Guarda progreso para evitar duplicados
 */

import fs from 'fs'
import path from 'path'

const REQUEST_COUNTER_FILE = 'places-api-requests-counter.json'
const PROCESSED_PLACES_FILE = 'processed-places.json'
const MAX_API_REQUESTS = 950
const TARGET_REQUESTS = 200 // Solo usar 200 de los 950 disponibles

// ⚠️ CATEGORÍAS ENFOCADAS EN NEGOCIOS QUE NECESITAN WEBPAGE
// Evitamos restaurantes/comida - ellos usan redes sociales más que webs
// Priorizamos servicios profesionales que NECESITAN presencia web seria
const CATEGORIAS = [
  // Belleza & Cuidado Personal (necesitan agenda online, portafolio)
  'barbería', 'peluquería', 'spa', 'salón de belleza', 'centro de estética',
  'uñas y pestañas', 'centro de masajes', 'tatuajes', 'depilación', 'maquillaje profesional',
  
  // Fitness & Salud (necesitan info de clases, horarios, membresías)
  'gimnasio', 'crossfit', 'yoga', 'pilates', 'fisioterapia',
  'nutricionista', 'veterinaria', 'óptica', 'consultorio odontológico',
  
  // Servicios Profesionales (necesitan credibilidad, portfolio, contacto)
  'abogado', 'contador', 'arquitecto', 'diseñador gráfico', 'fotógrafo',
  'agencia de publicidad', 'consultoría', 'agencia de viajes',
  
  // Retail Especializado (necesitan catálogo online)
  'boutique', 'zapatería', 'joyería', 'floristería', 'papelería',
  'tienda de regalos', 'librería', 'tienda de artesanías',
  
  // Entretenimiento & Educación (necesitan info de cursos, eventos)
  'academia de música', 'escuela de baile', 'centro de idiomas',
  'escuela de arte', 'centro de tutorías', 'guardería',
  
  // Servicios Técnicos (necesitan mostrar servicios, pedir cotizaciones)
  'taller mecánico', 'lavadero de autos', 'reparación de celulares',
  'electricista', 'plomero', 'carpintería', 'vidriería', 'tapicería',
  'cerrajería 24h', 'fumigación', 'mudanzas', 'limpieza profesional',
  
  // Bienes Raíces & Construcción
  'inmobiliaria', 'constructora', 'empresa de remodelación'
]

const CIUDAD = 'cali'
const LIMITE_POR_CATEGORIA = 25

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

function saveRequestCounter(counter) {
  fs.writeFileSync(REQUEST_COUNTER_FILE, JSON.stringify(counter, null, 2), 'utf-8')
}

function incrementRequestCounter() {
  const counter = loadRequestCounter()
  counter.count++
  counter.lastUpdated = new Date().toISOString()
  saveRequestCounter(counter)
  return counter
}

function loadProcessedPlaces() {
  try {
    if (fs.existsSync(PROCESSED_PLACES_FILE)) {
      return JSON.parse(fs.readFileSync(PROCESSED_PLACES_FILE, 'utf-8'))
    }
  } catch (error) {
    console.log('⚠️  No se pudo cargar lugares procesados')
  }
  return { places: {}, lastRun: null, totalProcessed: 0 }
}

function saveProcessedPlaces(data) {
  fs.writeFileSync(PROCESSED_PLACES_FILE, JSON.stringify(data, null, 2), 'utf-8')
}

async function main() {
  console.log('🎯 PRUEBA CONTROLADA: 200 REQUESTS')
  console.log('═══════════════════════════════════════════════════\n')

  const counter = loadRequestCounter()
  const startCount = counter.count
  const remaining = MAX_API_REQUESTS - startCount
  const requestsToUse = Math.min(TARGET_REQUESTS, remaining)

  console.log('📊 CUOTA DE API:')
  console.log(`   Usado hasta ahora: ${startCount}/${MAX_API_REQUESTS}`)
  console.log(`   Disponible: ${remaining}`)
  console.log(`   Usaremos en esta sesión: ${requestsToUse}`)
  console.log(`   Quedará después: ${remaining - requestsToUse}\n`)

  if (remaining < requestsToUse) {
    console.error(`❌ No hay suficientes requests disponibles (solo ${remaining} restantes)`)
    process.exit(1)
  }

  const processedPlaces = loadProcessedPlaces()
  console.log(`💾 Lugares ya procesados: ${processedPlaces.totalProcessed}`)
  console.log(`📅 Última ejecución: ${processedPlaces.lastRun || 'Nunca'}\n`)

  let requestsMade = 0
  let totalEncontradas = 0
  let totalNuevas = 0
  let totalDuplicadas = 0

  console.log(`🏙️  Ciudad: ${CIUDAD}`)
  console.log(`📋 Categorías a probar: ${CATEGORIAS.length}`)
  console.log(`🎯 Límite por categoría: ${LIMITE_POR_CATEGORIA}\n`)
  console.log('═══════════════════════════════════════════════════\n')

  for (const categoria of CATEGORIAS) {
    if (requestsMade >= requestsToUse) {
      console.log(`\n🎯 Meta alcanzada: ${requestsMade} requests usados`)
      break
    }

    console.log(`\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━`)
    console.log(`📦 ${categoria.toUpperCase()}`)
    console.log(`━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━`)

    try {
      const response = await fetch('http://localhost:3000/api/google-maps-search', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          niche: categoria,
          city: CIUDAD,
          limit: LIMITE_POR_CATEGORIA
        })
      })

      if (!response.ok) {
        const errorData = await response.json()
        console.error(`❌ Error: ${errorData.error}`)
        if (response.status === 429) {
          console.log('🚨 HARD CAP alcanzado - deteniendo')
          break
        }
        continue
      }

      const updatedCounter = incrementRequestCounter()
      requestsMade++

      const data = await response.json()
      const empresas = data.companies || []
      
      console.log(`\n✅ Request #${updatedCounter.count} completado (${requestsMade}/${requestsToUse} de esta sesión)`)
      console.log(`   Quedán: ${MAX_API_REQUESTS - updatedCounter.count} requests globales\n`)

      // Filtrar duplicados
      let nuevas = 0
      let duplicadas = 0

      for (const empresa of empresas) {
        const key = `${empresa.name}_${CIUDAD}`.toLowerCase().replace(/\s+/g, '_')
        
        if (processedPlaces.places[key]) {
          duplicadas++
        } else {
          processedPlaces.places[key] = {
            name: empresa.name,
            category: categoria,
            processedAt: new Date().toISOString(),
            hasWebsite: !!empresa.website,
            needsRedesign: empresa.websiteAnalysis?.needsRedesign || false
          }
          nuevas++
        }
      }

      totalEncontradas += empresas.length
      totalNuevas += nuevas
      totalDuplicadas += duplicadas

      console.log(`📊 Resultados:`)
      console.log(`   🔍 Encontradas: ${empresas.length}`)
      console.log(`   ✨ Nuevas: ${nuevas}`)
      console.log(`   ♻️  Duplicadas: ${duplicadas}`)

      if (empresas.length > 0) {
        console.log(`\n📋 Muestra (primeras 3):`)
        empresas.slice(0, 3).forEach((emp, i) => {
          const maps = emp.googleMapsData || {}
          console.log(`   ${i + 1}. ${emp.name}`)
          console.log(`      ⭐ ${maps.rating}/5 (${maps.totalReviews} reviews)`)
          console.log(`      🌐 ${emp.website || 'Sin website'}`)
          if (emp.websiteAnalysis) {
            console.log(`      📊 ${emp.websiteAnalysis.needsRedesign ? '⚠️ Necesita rediseño' : '✅ Web moderna'}`)
          }
        })
      }

      // Guardar progreso después de cada categoría
      processedPlaces.totalProcessed = Object.keys(processedPlaces.places).length
      processedPlaces.lastRun = new Date().toISOString()
      saveProcessedPlaces(processedPlaces)

      // Delay entre requests
      await new Promise(resolve => setTimeout(resolve, 2000))

    } catch (error) {
      console.error(`❌ Error: ${error.message}`)
    }
  }

  // Resumen final
  const finalCounter = loadRequestCounter()
  console.log('\n\n═══════════════════════════════════════════════════')
  console.log('✨ PRUEBA COMPLETADA')
  console.log('═══════════════════════════════════════════════════')
  console.log(`\n📊 ESTADÍSTICAS DE ESTA SESIÓN:`)
  console.log(`   🔢 Requests usados: ${requestsMade}/${requestsToUse}`)
  console.log(`   🏢 Empresas encontradas: ${totalEncontradas}`)
  console.log(`   ✨ Empresas nuevas: ${totalNuevas}`)
  console.log(`   ♻️  Empresas duplicadas: ${totalDuplicadas}`)
  
  console.log(`\n📊 CUOTA GLOBAL:`)
  console.log(`   📈 Usado total: ${finalCounter.count}/${MAX_API_REQUESTS}`)
  console.log(`   ✅ Restante: ${MAX_API_REQUESTS - finalCounter.count}`)
  console.log(`   📅 Periodo: ${finalCounter.resetDate}`)
  
  console.log(`\n💾 BASE DE DATOS:`)
  console.log(`   📂 Archivo: db.json`)
  console.log(`   📍 Ruta: ${path.join(process.cwd(), 'db.json')}`)
  console.log(`   🔍 Ver empresas en: http://localhost:3000/companies`)
  
  console.log(`\n💡 PRÓXIMOS PASOS:`)
  console.log(`   1. Revisa los resultados en: http://localhost:3000/companies`)
  console.log(`   2. Empresas guardadas en: db.json (${processedPlaces.totalProcessed} únicas)`)
  console.log(`   3. Para continuar: node run-200-requests.mjs`)
  console.log(`   4. Quedan ${MAX_API_REQUESTS - finalCounter.count} requests para el mes\n`)
}

main().catch(error => {
  console.error('\n❌ Error fatal:', error.message)
  process.exit(1)
})
