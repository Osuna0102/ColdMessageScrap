/**
 * Script SIMPLE Y RÁPIDO para buscar negocios locales
 * Solo busca en Google y extrae contactos, sin análisis LLM
 */

import fs from 'fs'

// Solo 10 categorías más prometedoras (MUY ESPECÍFICAS)
const CATEGORIAS = [
  'restaurante familiar cali',
  'barbería moderna cali',
  'cafetería independiente cali',
  'gimnasio local cali',
  'taller mecánico barrio cali',
  'peluquería tradicional cali',
  'spa tratamientos cali',
  'panadería artesanal cali',
  'ferretería barrio cali',
  'lavadero autos cali'
]

const LIMITE = 15 // Menos empresas por categoría para ir más rápido

async function main() {
  console.log('🚀 Búsqueda RÁPIDA de negocios locales en Cali\n')
  console.log(`📋 Categorías: ${CATEGORIAS.length}`)
  console.log(`🎯 Límite: ${LIMITE} por categoría`)
  console.log(`⏱️  Tiempo estimado: ~15-20 minutos\n`)

  const timestamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, -5)
  const filename = `negocios_cali_rapido_${timestamp}.csv`

  // CSV headers
  const headers = 'Nombre,Website,Email,Telefono,WhatsApp,Categoria,Score,Razones,Fecha\n'
  fs.writeFileSync(filename, '\ufeff' + headers, 'utf-8')
  console.log(`📄 CSV: ${filename}\n`)

  let totalEncontradas = 0
  let totalGuardadas = 0

  for (const [index, categoria] of CATEGORIAS.entries()) {
    console.log(`\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━`)
    console.log(`📦 [${index + 1}/${CATEGORIAS.length}] ${categoria}`)
    console.log(`━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━`)

    try {
      const response = await fetch('http://localhost:3000/api/colombia-trends', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          niche: categoria,
          limit: LIMITE,
          useLLM: false, // SIN LLM para ir más rápido
          analyzeExisting: false
        }),
        signal: AbortSignal.timeout(180000) // 3 minutos timeout
      })

      if (!response.ok) {
        console.log(`❌ Error HTTP ${response.status}`)
        continue
      }

      const data = await response.json()
      const empresas = data.companies || []
      
      totalEncontradas += empresas.length
      totalGuardadas += data.savedCompanies || 0

      if (empresas.length > 0) {
        console.log(`✅ ${empresas.length} empresas`)

        for (const emp of empresas) {
          const row = [
            `"${(emp.name || '').replace(/"/g, '""')}"`,
            `"${emp.website || ''}"`,
            `"${emp.email || ''}"`,
            `"${emp.phone || ''}"`,
            `"${emp.whatsapp || ''}"`,
            `"${categoria}"`,
            `"N/A"`,
            `"Sin análisis"`,
            `"${new Date().toISOString().split('T')[0]}"`
          ].join(',')

          fs.appendFileSync(filename, row + '\n', 'utf-8')
        }

        // Mostrar algunos
        console.log('📋 Algunas empresas:')
        empresas.slice(0, 3).forEach((emp, i) => {
          console.log(`  ${i + 1}. ${emp.name}`)
          console.log(`     ${emp.website}`)
          if (emp.email) console.log(`     ✉️  ${emp.email}`)
          if (emp.whatsapp) console.log(`     📱 ${emp.whatsapp}`)
        })
      } else {
        console.log(`⚠️  0 empresas`)
      }

      console.log(`⏳ Progreso: ${Math.round(((index + 1) / CATEGORIAS.length) * 100)}%`)

    } catch (error) {
      console.error(`❌ ${error.message}`)
    }

    // Pequeño delay
    await new Promise(r => setTimeout(r, 1000))
  }

  console.log('\n\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━')
  console.log('✨ COMPLETADO')
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━')
  console.log(`\n📊 Resultados:`)
  console.log(`   🔍 Empresas encontradas: ${totalEncontradas}`)
  console.log(`   💾 Empresas guardadas: ${totalGuardadas}`)
  console.log(`\n📁 CSV: ${filename}`)
  console.log(`\n💡 Ahora revisa el CSV y busca manualmente en Google Maps`)
  console.log(`   cada empresa para ver sus reviews y verificar que sean locales\n`)
}

main().catch(error => {
  console.error('\n❌ Error:', error.message)
  process.exit(1)
})
