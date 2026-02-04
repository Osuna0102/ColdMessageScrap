/**
 * Script para ver el estado de la cuota y datos guardados
 */

import fs from 'fs'
import path from 'path'

const REQUEST_COUNTER_FILE = 'places-api-requests-counter.json'
const PROCESSED_PLACES_FILE = 'processed-places.json'
const DB_FILE = 'db.json'
const MAX_API_REQUESTS = 950

function loadRequestCounter() {
  try {
    if (fs.existsSync(REQUEST_COUNTER_FILE)) {
      return JSON.parse(fs.readFileSync(REQUEST_COUNTER_FILE, 'utf-8'))
    }
  } catch (error) {
    console.log('⚠️  No se pudo cargar contador')
  }
  return { count: 0, resetDate: new Date().toISOString().split('T')[0] }
}

function loadProcessedPlaces() {
  try {
    if (fs.existsSync(PROCESSED_PLACES_FILE)) {
      return JSON.parse(fs.readFileSync(PROCESSED_PLACES_FILE, 'utf-8'))
    }
  } catch (error) {
    return null
  }
}

function loadDatabase() {
  try {
    if (fs.existsSync(DB_FILE)) {
      return JSON.parse(fs.readFileSync(DB_FILE, 'utf-8'))
    }
  } catch (error) {
    return null
  }
}

console.log('═══════════════════════════════════════════════════')
console.log('📊 ESTADO DEL SISTEMA')
console.log('═══════════════════════════════════════════════════\n')

// Cuota de API
const counter = loadRequestCounter()
const remaining = MAX_API_REQUESTS - counter.count
const percentUsed = ((counter.count / MAX_API_REQUESTS) * 100).toFixed(1)

console.log('🔒 CUOTA DE GOOGLE PLACES API:')
console.log(`   📊 Usado: ${counter.count}/${MAX_API_REQUESTS} (${percentUsed}%)`)
console.log(`   ✅ Disponible: ${remaining}`)
console.log(`   📅 Periodo actual: ${counter.resetDate}`)
console.log(`   🕐 Última actualización: ${counter.lastUpdated || 'N/A'}`)

// Barra de progreso
const barLength = 50
const usedBars = Math.round((counter.count / MAX_API_REQUESTS) * barLength)
const bar = '█'.repeat(usedBars) + '░'.repeat(barLength - usedBars)
console.log(`   ${bar}`)

if (remaining < 100) {
  console.log(`   ⚠️  ADVERTENCIA: Menos de 100 requests restantes!`)
} else if (remaining < 50) {
  console.log(`   🚨 PELIGRO: Menos de 50 requests restantes!`)
}

console.log()

// Lugares procesados
const processed = loadProcessedPlaces()
if (processed) {
  console.log('💾 LUGARES PROCESADOS (Cache):')
  console.log(`   📍 Total único: ${processed.totalProcessed}`)
  console.log(`   📅 Última ejecución: ${processed.lastRun ? new Date(processed.lastRun).toLocaleString() : 'Nunca'}`)
  console.log(`   📂 Archivo: ${PROCESSED_PLACES_FILE}`)
  
  // Contar por categoría
  const byCategory = {}
  Object.values(processed.places).forEach(place => {
    byCategory[place.category] = (byCategory[place.category] || 0) + 1
  })
  
  if (Object.keys(byCategory).length > 0) {
    console.log(`\n   📊 Por categoría:`)
    Object.entries(byCategory)
      .sort(([,a], [,b]) => b - a)
      .forEach(([cat, count]) => {
        console.log(`      ${cat}: ${count}`)
      })
  }
} else {
  console.log('💾 LUGARES PROCESADOS: Ninguno aún')
}

console.log()

// Base de datos
const db = loadDatabase()
if (db) {
  const companies = db.companies || []
  const totalCompanies = companies.length
  
  console.log('🗄️  BASE DE DATOS (db.json):')
  console.log(`   🏢 Total empresas: ${totalCompanies}`)
  console.log(`   📂 Ubicación: ${path.join(process.cwd(), DB_FILE)}`)
  console.log(`   🌐 Ver en navegador: http://localhost:3000/companies`)
  
  if (totalCompanies > 0) {
    // Estadísticas
    const withWebsite = companies.filter(c => c.website).length
    const needsRedesign = companies.filter(c => c.needsRedesign).length
    const withEmail = companies.filter(c => c.email).length
    const withPhone = companies.filter(c => c.phone).length
    const withWhatsApp = companies.filter(c => c.whatsapp).length
    const withGoogleMaps = companies.filter(c => c.googleMapsData).length
    
    console.log(`\n   📊 Estadísticas:`)
    console.log(`      🌐 Con website: ${withWebsite} (${((withWebsite/totalCompanies)*100).toFixed(1)}%)`)
    console.log(`      ⚠️  Necesitan rediseño: ${needsRedesign} (${((needsRedesign/totalCompanies)*100).toFixed(1)}%)`)
    console.log(`      📧 Con email: ${withEmail} (${((withEmail/totalCompanies)*100).toFixed(1)}%)`)
    console.log(`      📞 Con teléfono: ${withPhone} (${((withPhone/totalCompanies)*100).toFixed(1)}%)`)
    console.log(`      💬 Con WhatsApp: ${withWhatsApp} (${((withWhatsApp/totalCompanies)*100).toFixed(1)}%)`)
    console.log(`      🗺️  De Google Maps: ${withGoogleMaps} (${((withGoogleMaps/totalCompanies)*100).toFixed(1)}%)`)
    
    // Top 5 mejores prospectos
    const goodProspects = companies
      .filter(c => c.googleMapsData && (!c.website || c.needsRedesign))
      .sort((a, b) => (b.googleMapsData?.rating || 0) - (a.googleMapsData?.rating || 0))
      .slice(0, 5)
    
    if (goodProspects.length > 0) {
      console.log(`\n   ⭐ Top 5 mejores prospectos:`)
      goodProspects.forEach((c, i) => {
        const maps = c.googleMapsData
        console.log(`      ${i + 1}. ${c.name}`)
        console.log(`         ⭐ ${maps.rating}/5 (${maps.totalReviews} reviews)`)
        console.log(`         🌐 ${c.website || 'Sin website'}`)
        if (c.whatsapp) console.log(`         💬 WhatsApp: ${c.whatsapp}`)
        else if (c.phone) console.log(`         📞 ${c.phone}`)
      })
    }
  }
} else {
  console.log('🗄️  BASE DE DATOS: No encontrada')
}

console.log('\n═══════════════════════════════════════════════════')
console.log('💡 COMANDOS ÚTILES:')
console.log('═══════════════════════════════════════════════════')
console.log('   node check-status.mjs          - Ver este estado')
console.log('   node test-api.mjs              - Probar 1 request')
console.log('   node run-200-requests.mjs      - Usar 200 requests')
console.log('   node buscar-negocios-maps.mjs  - Búsqueda completa')
console.log('\n   🌐 http://localhost:3000/companies - Ver empresas')
console.log('   📂 db.json - Base de datos local')
console.log('═══════════════════════════════════════════════════\n')

// Verificar si el servidor está corriendo
try {
  const response = await fetch('http://localhost:3000/api/companies', { method: 'HEAD' })
  console.log('✅ Servidor Next.js está corriendo en http://localhost:3000\n')
} catch (error) {
  console.log('⚠️  Servidor Next.js no está corriendo. Ejecuta: npm run dev\n')
}
