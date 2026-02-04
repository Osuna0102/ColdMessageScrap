/**
 * Test script - Single category test to verify API and hard cap
 * 🚨 THIS WILL ONLY TEST 1 CATEGORY 🚨
 */

import fs from 'fs'

const REQUEST_COUNTER_FILE = 'places-api-requests-counter.json'
const MAX_API_REQUESTS = 950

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

async function testSingleRequest() {
  console.log('🧪 TEST DE API - UNA SOLA CATEGORÍA\n')
  console.log('═══════════════════════════════════════════════════')
  
  // Verificar límite
  const counter = loadRequestCounter()
  const remaining = checkRequestLimit()
  
  console.log('🔒 HARD CAP STATUS:')
  console.log(`   📊 Usado: ${counter.count}/${MAX_API_REQUESTS}`)
  console.log(`   ✅ Disponible: ${remaining}`)
  console.log(`   📅 Periodo: ${counter.resetDate}`)
  console.log('═══════════════════════════════════════════════════\n')

  // Test con una sola categoría
  const testCategory = 'cafetería'
  const testCity = 'cali'
  
  console.log(`🧪 Probando: "${testCategory}" en ${testCity}`)
  console.log('⚠️  Este test usará SOLO 1 request\n')

  try {
    // Verificar límite antes de la llamada
    checkRequestLimit()
    
    const response = await fetch('http://localhost:3000/api/google-maps-search', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        niche: testCategory,
        city: testCity,
        limit: 5 // Solo 5 para el test
      })
    })

    if (!response.ok) {
      const errorData = await response.json()
      console.error(`❌ Error HTTP ${response.status}:`, errorData.error || 'Error desconocido')
      
      if (response.status === 429) {
        console.error('🚨 HARD CAP alcanzado por la API')
      }
      
      return
    }

    // Incrementar contador DESPUÉS del request exitoso
    const updatedCounter = incrementRequestCounter()
    console.log(`\n📊 Request completado: #${updatedCounter.count}/${MAX_API_REQUESTS}`)
    console.log(`✅ Restantes: ${MAX_API_REQUESTS - updatedCounter.count}\n`)

    const data = await response.json()
    const empresas = data.companies || []

    console.log('═══════════════════════════════════════════════════')
    console.log('✅ TEST EXITOSO')
    console.log('═══════════════════════════════════════════════════')
    console.log(`🏢 Empresas encontradas: ${empresas.length}`)
    
    if (empresas.length > 0) {
      console.log('\n📋 Empresas encontradas:')
      empresas.forEach((emp, i) => {
        const maps = emp.googleMapsData || {}
        console.log(`\n${i + 1}. ${emp.name}`)
        console.log(`   ⭐ Rating: ${maps.rating}/5 (${maps.totalReviews} reviews)`)
        console.log(`   🌐 ${emp.website || 'Sin website'}`)
        console.log(`   📞 ${emp.phone || 'Sin teléfono'}`)
        console.log(`   📧 ${emp.email || 'Sin email'}`)
      })
    }

    console.log('\n═══════════════════════════════════════════════════')
    console.log('💡 PRÓXIMO PASO:')
    console.log('   Si esto funciona, ejecuta: node buscar-negocios-maps.mjs')
    console.log('   El límite estará protegido automáticamente')
    console.log('═══════════════════════════════════════════════════\n')

  } catch (error) {
    console.error('❌ Error en el test:', error.message)
  }
}

// Ejecutar test
testSingleRequest().catch(error => {
  console.error('\n❌ Error fatal:', error.message)
  process.exit(1)
})
