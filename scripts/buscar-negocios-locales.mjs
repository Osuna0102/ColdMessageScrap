import { searchLocalTrendingBusinesses } from '../src/lib/local-trends-scraper.js'
import { db } from '../src/lib/db.js'
import fs from 'fs'
import path from 'path'

/**
 * Script para buscar negocios locales trending en múltiples categorías
 * y exportar los resultados a CSV
 */

// Categorías de negocios que típicamente necesitan presencia digital
const CATEGORIAS = [
  // Comida & Bebida
  'restaurante local',
  'cafetería artesanal',
  'panadería',
  'heladería',
  'food truck',
  'plazoleta de comidas',
  'bar',
  'cervecería artesanal',
  'pastelería',
  'comida rápida local',
  
  // Servicios personales
  'peluquería',
  'barbería',
  'spa',
  'salón de belleza',
  'centro de estética',
  'tatuajes',
  'uñas',
  'masajes',
  
  // Retail & Comercio
  'tienda de ropa boutique',
  'zapatería local',
  'joyería',
  'floristería',
  'librería',
  'papelería',
  'tienda de regalos',
  'artesanías',
  
  // Servicios técnicos
  'taller mecánico',
  'lavadero de autos',
  'taller de bicicletas',
  'cerrajería',
  'electricista',
  'plomería',
  
  // Salud & Bienestar
  'consultorio dental',
  'consultorio veterinario',
  'gimnasio local',
  'centro de yoga',
  'fisioterapia',
  
  // Educación & Entretenimiento
  'academia de música',
  'academia de baile',
  'centro de idiomas',
  'sala de videojuegos',
  'escape room',
  
  // Otros
  'ferretería',
  'carpintería',
  'taller de costura',
  'lavandería',
  'funeraria'
]

// Ciudades principales de Colombia
const CIUDADES = ['cali', 'bogotá', 'medellín', 'barranquilla', 'cartagena']

interface CSVRow {
  Nombre: string
  Website: string
  Email: string
  Telefono: string
  WhatsApp: string
  Categoria: string
  Ciudad: string
  Score: string
  NecesitaRediseño: string
  Razones: string
  FechaEncontrado: string
}

async function exportToCSV(data: CSVRow[], filename: string) {
  const headers = Object.keys(data[0] || {})
  const csvContent = [
    headers.join(','),
    ...data.map(row => 
      headers.map(header => {
        const value = row[header as keyof CSVRow] || ''
        // Escapar comillas y comas
        return `"${value.toString().replace(/"/g, '""')}"`
      }).join(',')
    )
  ].join('\n')

  const outputPath = path.join(process.cwd(), filename)
  fs.writeFileSync(outputPath, '\ufeff' + csvContent, 'utf-8') // UTF-8 BOM para Excel
  console.log(`\n✅ CSV exportado: ${outputPath}`)
  return outputPath
}

async function main() {
  console.log('🚀 Iniciando búsqueda masiva de negocios locales trending\n')
  console.log(`📋 Categorías a buscar: ${CATEGORIAS.length}`)
  console.log(`🏙️  Ciudades: ${CIUDADES.join(', ')}`)
  console.log(`🎯 Límite por categoría: 25 empresas\n`)

  const allResults: CSVRow[] = []
  const sessionId = `local_trends_${Date.now()}`
  let totalProcessed = 0
  let totalSaved = 0

  // Seleccionar ciudad (rotar entre ciudades o usar una específica)
  const city = 'cali' // Cambiar según preferencia

  for (const [index, categoria] of CATEGORIAS.entries()) {
    console.log(`\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━`)
    console.log(`📦 [${index + 1}/${CATEGORIAS.length}] Buscando: ${categoria} en ${city}`)
    console.log(`━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n`)

    try {
      const companies = await searchLocalTrendingBusinesses(
        categoria,
        city,
        25, // límite por categoría
        true // usar LLM
      )

      totalProcessed += companies.length
      console.log(`\n✅ Encontradas ${companies.length} empresas para "${categoria}"`)

      // Guardar en base de datos y preparar para CSV
      for (const company of companies) {
        // Verificar si ya existe
        const exists = db.data.companies.some(
          c => c.website === company.website || c.email === company.email
        )

        if (!exists) {
          const newId = db.data.companies.length > 0 
            ? Math.max(...db.data.companies.map(c => c.id)) + 1 
            : 1

          db.data.companies.push({
            id: newId,
            name: company.name,
            email: company.email,
            phone: company.phone,
            website: company.website,
            contacted: false,
            interested: false,
            userId: 1,
            messages: [],
            createdAt: new Date().toISOString(),
            niche: categoria,
            sessionId,
            selectedForEmail: false,
            scrapedAt: new Date().toISOString(),
            country: 'Colombia',
            whatsapp: company.whatsapp
          })

          totalSaved++
        }

        // Agregar a CSV
        allResults.push({
          Nombre: company.name,
          Website: company.website,
          Email: company.email || '',
          Telefono: company.phone || '',
          WhatsApp: company.whatsapp || '',
          Categoria: categoria,
          Ciudad: city,
          Score: company.websiteAnalysis?.score?.toString() || 'Sin análisis',
          NecesitaRediseño: company.websiteAnalysis?.needsRedesign ? 'Sí' : 'No',
          Razones: company.websiteAnalysis?.reasons?.join('; ') || '',
          FechaEncontrado: new Date().toISOString().split('T')[0]
        })
      }

      // Guardar progreso en la BD cada 5 categorías
      if ((index + 1) % 5 === 0) {
        await db.write()
        console.log(`\n💾 Progreso guardado en base de datos`)
      }

      // Delay entre categorías
      await new Promise(resolve => setTimeout(resolve, 3000))

    } catch (error) {
      console.error(`❌ Error en categoría "${categoria}":`, error instanceof Error ? error.message : 'Unknown')
    }
  }

  // Guardar en base de datos
  await db.write()
  console.log(`\n💾 Base de datos actualizada`)

  // Exportar a CSV
  const timestamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, -5)
  const filename = `negocios_locales_${city}_${timestamp}.csv`
  const csvPath = await exportToCSV(allResults, filename)

  // Resumen final
  console.log('\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━')
  console.log('✨ BÚSQUEDA COMPLETADA')
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━')
  console.log(`📊 Estadísticas:`)
  console.log(`   - Categorías buscadas: ${CATEGORIAS.length}`)
  console.log(`   - Empresas encontradas: ${totalProcessed}`)
  console.log(`   - Empresas nuevas guardadas en BD: ${totalSaved}`)
  console.log(`   - Ciudad: ${city}`)
  console.log(`\n📁 Archivo CSV generado: ${filename}`)
  console.log(`📂 Ruta completa: ${csvPath}`)
  console.log(`\n💡 Ahora puedes abrir el CSV en Excel y revisar los resultados`)
  console.log(`💡 También puedes ver las empresas en: http://localhost:3000/companies`)
  console.log('\n✅ ¡Listo para contactar empresas! 🚀\n')
}

// Ejecutar
main().catch(error => {
  console.error('❌ Error fatal:', error)
  process.exit(1)
})
