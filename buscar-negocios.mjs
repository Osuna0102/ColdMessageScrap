/**
 * Script para buscar negocios locales trending y exportar a CSV
 * Usa la API directamente para evitar problemas de módulos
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
const PROGRESS_FILE = 'buscar-negocios-progress.json'
const MAX_RETRIES = 5
const BASE_DELAY = 10000 // 10 segundos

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
  console.log('🚀 Iniciando búsqueda masiva de negocios locales trending\n')
  console.log(`📋 Total de categorías: ${CATEGORIAS.length}`)
  console.log(`🏙️  Ciudad: ${CIUDAD}`)
  console.log(`🎯 Límite por categoría: ${LIMITE_POR_CATEGORIA}\n`)
  console.log(`⏱️  Tiempo estimado: ~${Math.ceil(CATEGORIAS.length * 2)} minutos\n`)

  // Cargar progreso previo
  const progress = loadProgress()
  const startIndex = progress.lastCategoryIndex + 1
  
  const allResults = []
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
    filename = `negocios_locales_${CIUDAD}_${timestamp}.csv`
    const headers = 'Nombre,Website,Email,Telefono,WhatsApp,Categoria,Ciudad,Score,NecesitaRediseño,Razones,FechaEncontrado\n'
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
        // Llamar a la API local
        const response = await fetch('http://localhost:3000/api/colombia-trends', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            niche: `${categoria} ${CIUDAD}`,
            limit: LIMITE_POR_CATEGORIA,
            useLLM: true,
            analyzeExisting: false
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
          throw new Error(`HTTP ${response.status}`)
        }
        
        success = true

      const data = await response.json()
      const empresas = data.companies || []
      
      totalEncontradas += empresas.length
      totalGuardadas += data.savedCompanies || 0

      if (empresas.length > 0) {
        categoriasExitosas++
        console.log(`✅ ${empresas.length} empresas encontradas`)

        // Agregar al CSV
        for (const emp of empresas) {
          const row = [
            `"${(emp.name || '').replace(/"/g, '""')}"`,
            `"${emp.website || ''}"`,
            `"${emp.email || ''}"`,
            `"${emp.phone || ''}"`,
            `"${emp.whatsapp || ''}"`,
            `"${categoria}"`,
            `"${CIUDAD}"`,
            `"${emp.websiteAnalysis?.score || 'N/A'}"`,
            `"${emp.websiteAnalysis?.needsRedesign ? 'Sí' : 'No'}"`,
            `"${emp.websiteAnalysis?.reasons?.join('; ') || ''}"`,
            `"${new Date().toISOString().split('T')[0]}"`
          ].join(',')

          fs.appendFileSync(filename, row + '\n', 'utf-8')
        }

        // Mostrar top 3
        console.log('\n📋 Top 3 empresas:')
        empresas.slice(0, 3).forEach((emp, i) => {
          console.log(`  ${i + 1}. ${emp.name}`)
          console.log(`     🌐 ${emp.website}`)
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

      // Delay entre categorías
      await new Promise(resolve => setTimeout(resolve, 2000))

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
  console.log(`\n📁 Archivo CSV: ${filename}`)
  console.log(`📂 Ubicación: ${path.join(process.cwd(), filename)}`)
  
  console.log(`\n💡 Próximos pasos:`)
  console.log(`   1. Abre ${filename} en Excel`)
  console.log(`   2. Filtra por Score > 50 para mejores oportunidades`)
  console.log(`   3. Verifica contactos (Email o WhatsApp)`)
  console.log(`   4. ¡Empieza a contactar! 🚀`)
  console.log(`\n   También puedes ver en: http://localhost:3000/companies\n`)
}

// Ejecutar
main().catch(error => {
  console.error('\n❌ Error fatal:', error.message)
  process.exit(1)
})
