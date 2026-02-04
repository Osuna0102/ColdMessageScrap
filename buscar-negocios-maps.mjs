/**
 * Script para buscar negocios locales desde Google Maps/Places API
 * Más preciso que búsqueda de Google regular, con datos de reviews y contactos
 */

import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

// Categorías de negocios que típicamente necesitan presencia digital
const CATEGORIAS = [
  // Comida & Bebida (más específicas y locales)
  'plazoleta de comidas',
  'restaurante familiar',
  'cafetería de barrio',
  'panadería artesanal',
  'heladería artesanal',
  'food truck',
  'hamburguesería local',
  'pizzería local',
  'comida típica',
  'asadero',
  
  // Servicios personales
  'peluquería de barrio',
  'barbería moderna',
  'spa local',
  'salón de belleza',
  'uñas y pestañas',
  'centro de tatuajes',
  'estudio de piercing',
  'masajes terapéuticos',
  
  // Retail pequeño
  'boutique de ropa',
  'tienda de accesorios',
  'zapatería local',
  'joyería artesanal',
  'floristería',
  'papelería y útiles',
  'tienda de regalos',
  'artesanías locales',
  'tienda de plantas',
  
  // Servicios técnicos locales
  'taller mecánico de barrio',
  'lavadero de autos',
  'taller de motos',
  'cerrajería 24h',
  'reparación de celulares',
  'servicio técnico electrodomésticos',
  
  // Salud & Bienestar
  'consultorio odontológico',
  'veterinaria',
  'gimnasio local',
  'box de crossfit',
  'centro de yoga',
  'estudio de pilates',
  'fisioterapia',
  'nutrición',
  
  // Educación & Entretenimiento
  'academia de música',
  'escuela de baile',
  'centro de idiomas',
  'sala de videojuegos',
  'billar y pool',
  'paintball',
  'karting',
  
  // Servicios varios
  'ferretería de barrio',
  'vidriería',
  'cerrajería',
  'carpintería',
  'tapicería',
  'taller de costura',
  'lavandería',
  'tintorería',
  'alquiler de disfraces'
]

// Ciudad principal (Cali por defecto, cambiar según necesidad)
const CIUDAD = 'cali'
const LIMITE_POR_CATEGORIA = 25
const PROGRESS_FILE = 'buscar-negocios-maps-progress.json'
const REQUEST_COUNTER_FILE = 'places-api-requests-counter.json'
const MAX_API_REQUESTS = 950 // HARD CAP - Free tier is 1000, we use 950 to be safe
const MAX_RETRIES = 5
const BASE_DELAY = 10000 // 10 segundos

// 🚨 FUNCIONES DE CONTROL DE LÍMITE DE API 🚨
function loadRequestCounter() {
  try {
    if (fs.existsSync(REQUEST_COUNTER_FILE)) {
      const data = JSON.parse(fs.readFileSync(REQUEST_COUNTER_FILE, 'utf-8'))
      return data
    }
  } catch (error) {
    console.log('⚠️  No se pudo cargar contador de requests\n')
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

function checkRequestLimit() {
  const counter = loadRequestCounter()
  const remaining = MAX_API_REQUESTS - counter.count
  
  if (remaining <= 0) {
    console.error('\n🚨🚨🚨 HARD CAP REACHED 🚨🚨🚨')
    console.error(`❌ Se alcanzó el límite de ${MAX_API_REQUESTS} requests de la API`)
    console.error(`❌ Requests usados: ${counter.count}/${MAX_API_REQUESTS}`)
    console.error(`❌ Para continuar, espera hasta el próximo mes o elimina: ${REQUEST_COUNTER_FILE}\n`)
    process.exit(1)
  }
  
  return remaining
}

// Cargar progreso guardado
function loadProgress() {
  try {
    if (fs.existsSync(PROGRESS_FILE)) {
      const data = JSON.parse(fs.readFileSync(PROGRESS_FILE, 'utf-8'))
      console.log(`📂 Progreso cargado: última categoría completada = ${data.lastCategoryIndex}/${CATEGORIAS.length}\n`)
      return data
    }
  } catch (error) {
    console.log('⚠️  No se pudo cargar progreso previo, empezando desde el inicio\n')
  }
  return { lastCategoryIndex: -1, filename: null, timestamp: null }
}

// Guardar progreso
function saveProgress(index, filename) {
  fs.writeFileSync(PROGRESS_FILE, JSON.stringify({
    lastCategoryIndex: index,
    filename,
    timestamp: new Date().toISOString()
  }), 'utf-8')
}

// Esperar con mensaje
async function waitWithBackoff(retryCount, reason = '') {
  const delay = BASE_DELAY * Math.pow(2, retryCount) // Exponential backoff
  console.log(`⏸️  ${reason}. Esperando ${Math.round(delay/1000)}s antes de reintentar...`)
  await new Promise(resolve => setTimeout(resolve, delay))
}

async function main() {
  console.log('🗺️  Iniciando búsqueda desde Google Maps/Places API\n')
  
  // 🚨 VERIFICAR LÍMITE DE API ANTES DE EMPEZAR 🚨
  const requestCounter = loadRequestCounter()
  const remaining = checkRequestLimit()
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━')
  console.log('🔒 LÍMITE DE API (HARD CAP)')
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━')
  console.log(`📊 Requests usados: ${requestCounter.count}/${MAX_API_REQUESTS}`)
  console.log(`✅ Requests disponibles: ${remaining}`)
  console.log(`🗓️  Periodo: ${requestCounter.resetDate}`)
  console.log('⚠️  El script SE DETENDRÁ al alcanzar el límite\n')
  
  console.log('📋 Ventajas de Google Maps:')
  console.log('   ✅ Reviews recientes = negocios activos')
  console.log('   ✅ Datos de contacto verificados')
  console.log('   ✅ Información de ubicación precisa')
  console.log('   ✅ Menos rate limits que Google Search\n')
  console.log(`📋 Total de categorías: ${CATEGORIAS.length}`)
  console.log(`🏙️  Ciudad: ${CIUDAD}`)
  console.log(`🎯 Límite por categoría: ${LIMITE_POR_CATEGORIA}\n`)

  // Cargar progreso previo
  const progress = loadProgress()
  const startIndex = progress.lastCategoryIndex + 1
  
  let totalEncontradas = 0
  let totalGuardadas = 0
  let categoriasExitosas = 0

  // Usar archivo existente o crear nuevo
  let filename
  if (startIndex > 0 && progress.filename && fs.existsSync(progress.filename)) {
    filename = progress.filename
    console.log(`📂 Continuando en archivo existente: ${filename}\n`)
    console.log(`🔄 Reanudando desde categoría ${startIndex + 1}/${CATEGORIAS.length}: "${CATEGORIAS[startIndex]}"\n`)
  } else {
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, -5)
    filename = `negocios_maps_${CIUDAD}_${timestamp}.csv`
    const headers = 'Nombre,Website,Email,Telefono,WhatsApp,Categoria,Ciudad,Rating,TotalReviews,ReviewsRecientes,Direccion,Score,NecesitaRediseño,Razones,FechaEncontrado\n'
    fs.writeFileSync(filename, '\ufeff' + headers, 'utf-8')
    console.log(`📄 Archivo CSV creado: ${filename}\n`)
  }

  for (let index = startIndex; index < CATEGORIAS.length; index++) {
    const categoria = CATEGORIAS[index]
    console.log(`\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━`)
    console.log(`📦 [${index + 1}/${CATEGORIAS.length}] ${categoria} en ${CIUDAD}`)
    console.log(`━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━`)

    let retryCount = 0
    let success = false
    
    while (retryCount < MAX_RETRIES && !success) {
      try {
        // 🚨 VERIFICAR LÍMITE ANTES DE CADA REQUEST 🚨
        const remaining = checkRequestLimit()
        if (remaining <= 10) {
          console.warn(`⚠️  ADVERTENCIA: Solo quedan ${remaining} requests disponibles!`)
        }
        
        // Llamar a la nueva API de Google Maps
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

        // Manejo especial para error 429
        if (response.status === 429) {
          retryCount++
          if (retryCount < MAX_RETRIES) {
            await waitWithBackoff(retryCount, `Rate limit alcanzado (429) - intento ${retryCount}/${MAX_RETRIES}`)
            continue
          } else {
            throw new Error(`Rate limit persistente después de ${MAX_RETRIES} intentos`)
          }
        }

        if (!response.ok) {
          const errorData = await response.json()
          throw new Error(`HTTP ${response.status}: ${errorData.error || 'Error desconocido'}`)
        }
        
        success = true
        
        // 🚨 INCREMENTAR CONTADOR DESPUÉS DE REQUEST EXITOSO 🚨
        const updatedCounter = incrementRequestCounter()
        console.log(`📊 API Request #${updatedCounter.count}/${MAX_API_REQUESTS} (${MAX_API_REQUESTS - updatedCounter.count} restantes)`)

        const data = await response.json()
        const empresas = data.companies || []
        
        totalEncontradas += empresas.length
        totalGuardadas += data.savedCompanies || 0

        if (empresas.length > 0) {
          categoriasExitosas++
          console.log(`✅ ${empresas.length} empresas encontradas`)

          // Agregar al CSV
          for (const emp of empresas) {
            const mapsData = emp.googleMapsData || {}
            const row = [
              `"${(emp.name || '').replace(/"/g, '""')}"`,
              `"${emp.website || ''}"`,
              `"${emp.email || ''}"`,
              `"${emp.phone || ''}"`,
              `"${emp.whatsapp || ''}"`,
              `"${categoria}"`,
              `"${CIUDAD}"`,
              `"${mapsData.rating || 'N/A'}"`,
              `"${mapsData.totalReviews || 0}"`,
              `"${mapsData.recentReviewsCount || 0}"`,
              `"${(mapsData.address || '').replace(/"/g, '""')}"`,
              `"${emp.websiteAnalysis?.score || 'Sin web'}"`,
              `"${emp.websiteAnalysis?.needsRedesign ? 'Sí' : emp.website ? 'No' : 'Sin web'}"`,
              `"${emp.websiteAnalysis?.reasons?.join('; ') || ''}"`,
              `"${new Date().toISOString().split('T')[0]}"`
            ].join(',')

            fs.appendFileSync(filename, row + '\n', 'utf-8')
          }

          // Mostrar top 3
          console.log('\n📋 Top 3 empresas:')
          empresas.slice(0, 3).forEach((emp, i) => {
            const maps = emp.googleMapsData || {}
            console.log(`  ${i + 1}. ${emp.name}`)
            console.log(`     ⭐ Rating: ${maps.rating}/5 (${maps.totalReviews} reviews)`)
            if (maps.recentReviewsCount > 0) {
              console.log(`     📅 Reviews recientes: ${maps.recentReviewsCount}`)
            }
            console.log(`     🌐 ${emp.website || 'Sin website'}`)
            if (emp.websiteAnalysis) {
              console.log(`     📊 Score: ${emp.websiteAnalysis.score}/100`)
            }
          })
        } else {
          console.log(`⚠️  0 empresas encontradas`)
        }

        // Progreso
        const progreso = Math.round(((index + 1) / CATEGORIAS.length) * 100)
        console.log(`\n⏳ Progreso total: ${progreso}% (${index + 1}/${CATEGORIAS.length})`)
        
        // Guardar progreso después de cada categoría exitosa
        saveProgress(index, filename)

        // Delay entre categorías (más corto para Maps API)
        await new Promise(resolve => setTimeout(resolve, 3000))

      } catch (error) {
        console.error(`❌ Error: ${error.message}`)
        
        if (retryCount >= MAX_RETRIES) {
          console.log(`⚠️  Máximo de reintentos alcanzado. Guardando progreso y continuando...`)
          saveProgress(index - 1, filename) // Guardar categoría anterior como última exitosa
          break // Salir del while loop
        }
      }
    } // Fin del while de reintentos
    
    if (!success) {
      console.log(`⏭️  Saltando categoría "${categoria}" después de múltiples errores\n`)
    }
  }

  // Resumen final
  console.log('\n\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━')
  console.log('✨ BÚSQUEDA COMPLETADA')
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━')
  console.log(`\n📊 Estadísticas finales:`)
  console.log(`   ✅ Categorías exitosas: ${categoriasExitosas}/${CATEGORIAS.length}`)
  console.log(`   🔍 Empresas encontradas: ${totalEncontradas}`)
  console.log(`   💾 Empresas guardadas en BD: ${totalGuardadas}`)
  console.log(`   🏙️  Ciudad: ${CIUDAD}`)
  console.log(`   🗺️  Fuente: Google Maps/Places API`)
  console.log(`\n📁 Archivo CSV: ${filename}`)
  console.log(`📂 Ubicación: ${path.join(process.cwd(), filename)}`)
  
  console.log(`\n💡 Próximos pasos:`)
  console.log(`   1. Abre ${filename} en Excel`)
  console.log(`   2. Filtra por Rating > 4.0 para mejores negocios`)
  console.log(`   3. Busca ReviewsRecientes > 0 (negocios activos)`)
  console.log(`   4. Verifica contactos (Email, WhatsApp o Teléfono)`)
  console.log(`   5. ¡Empieza a contactar! 🚀`)
  console.log(`\n   También puedes ver en: http://localhost:3000/companies\n`)
  
  // Limpiar archivo de progreso al completar
  if (fs.existsSync(PROGRESS_FILE)) {
    fs.unlinkSync(PROGRESS_FILE)
    console.log('🧹 Progreso limpiado (búsqueda completa)\n')
  }
}

// Ejecutar
main().catch(error => {
  console.error('\n❌ Error fatal:', error.message)
  process.exit(1)
})
