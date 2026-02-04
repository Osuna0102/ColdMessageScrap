import axios from 'axios'

/**
 * LM Studio Analyzer - Conecta con modelos LLM locales para analizar sitios web
 * 
 * Modelos recomendados:
 * - Llama 3.2 3B Instruct (rápido, 2GB RAM)
 * - Phi-3 Mini 3.8B (bueno para clasificación, 2.5GB RAM)
 * - Mistral 7B Instruct (mejor calidad, 4GB RAM)
 */

export interface WebsiteAnalysis {
  score: number; // 0-100 - qué tan viejo/feo es el sitio
  hasWebsite: boolean;
  isModern: boolean;
  needsRedesign: boolean;
  reasons: string[];
  recommendations: string[];
}

/**
 * Conecta con LM Studio local para analizar la calidad de un sitio web
 */
export async function analyzeWebsiteWithLLM(
  htmlContent: string,
  url: string,
  lmStudioUrl: string = 'http://127.0.0.1:1234/v1/chat/completions'
): Promise<WebsiteAnalysis> {
  try {
    const prompt = `Eres un experto en diseño web moderno. Analiza este sitio web y determina si necesita un rediseño.

URL: ${url}

HTML Preview (primeros 5000 caracteres):
${htmlContent.substring(0, 5000)}

Analiza y responde SOLO con un JSON válido en este formato:
{
  "score": <número 0-100, donde 100 = muy malo/viejo/feo, 0 = perfecto>,
  "hasWebsite": <true/false>,
  "isModern": <true/false>,
  "needsRedesign": <true/false>,
  "reasons": ["razón 1", "razón 2", ...],
  "recommendations": ["recomendación 1", "recomendación 2", ...]
}

Criterios para dar score alto (necesita rediseño):
- Diseño de los 90s/2000s
- Sin responsive design
- Colores desactualizados
- Fuentes antiguas (Times New Roman, Comic Sans, etc)
- Sin HTTPS
- Layouts con tablas
- Flash, frames antiguos
- Muy poco contenido visual
- Navegación confusa
- Sin call-to-action claro

Responde SOLO con el JSON, sin explicaciones adicionales.`

    console.log('🤖 Consultando LM Studio...')
    
    const response = await axios.post(
      lmStudioUrl,
      {
        model: 'local-model', // LM Studio usa el modelo cargado
        messages: [
          {
            role: 'system',
            content: 'Eres un experto en diseño web que analiza sitios y genera solo respuestas JSON válidas.'
          },
          {
            role: 'user',
            content: prompt
          }
        ],
        temperature: 0.3, // Bajo para respuestas más consistentes
        max_tokens: 500,
        stream: false
      },
      {
        timeout: 30000, // 30 segundos timeout
        headers: {
          'Content-Type': 'application/json'
        }
      }
    )

    const content = response.data.choices[0].message.content
    console.log('🤖 Respuesta LLM:', content)

    // Extraer JSON de la respuesta (puede venir con texto adicional)
    const jsonMatch = content.match(/\{[\s\S]*\}/)
    if (!jsonMatch) {
      throw new Error('No se pudo extraer JSON de la respuesta del LLM')
    }

    const analysis: WebsiteAnalysis = JSON.parse(jsonMatch[0])
    
    // Validar estructura
    if (typeof analysis.score !== 'number' || 
        typeof analysis.needsRedesign !== 'boolean') {
      throw new Error('Respuesta del LLM con estructura inválida')
    }

    console.log(`✅ Análisis completado - Score: ${analysis.score}/100, Necesita rediseño: ${analysis.needsRedesign}`)
    
    return analysis

  } catch (error) {
    const errorMsg = error instanceof Error ? error.message : 'Unknown error'
    console.error('❌ Error al analizar con LLM:', errorMsg)
    
    // Detalles adicionales del error
    if (error instanceof Error && 'response' in error) {
      const axiosError = error as any
      console.error('   Status:', axiosError.response?.status)
      console.error('   Data:', JSON.stringify(axiosError.response?.data).substring(0, 200))
    }
    
    // Fallback: análisis básico sin LLM
    return analyzeWebsiteBasic(htmlContent, url)
  }
}

/**
 * Análisis básico sin LLM como fallback
 */
function analyzeWebsiteBasic(htmlContent: string, url: string): WebsiteAnalysis {
  const html = htmlContent.toLowerCase()
  let score = 0
  const reasons: string[] = []
  const recommendations: string[] = []

  // Verificar señales de sitio antiguo
  if (!url.startsWith('https://')) {
    score += 15
    reasons.push('No usa HTTPS (inseguro)')
    recommendations.push('Migrar a HTTPS')
  }

  if (html.includes('<table') && html.includes('cellpadding')) {
    score += 20
    reasons.push('Usa tablas para layout (técnica de los 90s)')
    recommendations.push('Usar CSS Grid o Flexbox moderno')
  }

  if (html.includes('flash') || html.includes('.swf')) {
    score += 25
    reasons.push('Usa Flash (obsoleto desde 2020)')
    recommendations.push('Reemplazar con HTML5/JavaScript moderno')
  }

  if (!html.includes('viewport') && !html.includes('responsive')) {
    score += 20
    reasons.push('No parece ser responsive')
    recommendations.push('Implementar diseño responsive')
  }

  if (html.includes('comic sans') || html.includes('times new roman')) {
    score += 10
    reasons.push('Usa fuentes desactualizadas')
    recommendations.push('Usar fuentes modernas (Google Fonts)')
  }

  if (!html.includes('meta name="description"')) {
    score += 10
    reasons.push('Sin meta description (malo para SEO)')
    recommendations.push('Agregar meta tags para SEO')
  }

  // Verificar frameworks modernos (buenos)
  const modernFrameworks = ['react', 'vue', 'next', 'tailwind', 'bootstrap']
  const hasModernFramework = modernFrameworks.some(fw => html.includes(fw))
  
  if (hasModernFramework) {
    score -= 20 // Reduce el score si usa frameworks modernos
    score = Math.max(0, score)
  }

  // Score final
  score = Math.min(100, Math.max(0, score))
  
  const needsRedesign = score >= 40
  const isModern = score < 30

  if (reasons.length === 0) {
    reasons.push('Análisis básico - sin LLM disponible')
  }

  if (recommendations.length === 0 && needsRedesign) {
    recommendations.push('Considera un rediseño moderno')
  }

  return {
    score,
    hasWebsite: true,
    isModern,
    needsRedesign,
    reasons,
    recommendations
  }
}

/**
 * Verifica si LM Studio está corriendo y si tiene un modelo de chat cargado
 */
export async function checkLMStudioStatus(lmStudioUrl: string = 'http://127.0.0.1:1234/v1/models'): Promise<boolean> {
  try {
    const response = await axios.get(lmStudioUrl, { timeout: 5000 })
    const models = response.data.data || []
    
    console.log('✅ LM Studio está corriendo')
    console.log('📋 Modelos disponibles:', models.map((m: any) => m.id).join(', ') || 'Ninguno')
    
    // Verificar que haya un modelo de chat (no solo embeddings)
    const hasChatModel = models.some((m: any) => 
      !m.id.includes('embedding') && 
      !m.id.includes('nomic-embed')
    )
    
    if (!hasChatModel && models.length > 0) {
      console.warn('⚠️  Solo hay modelos de embeddings cargados')
      console.warn('💡 Necesitas cargar un modelo de CHAT/COMPLETIONS (no embeddings)')
      return false
    }
    
    return models.length > 0
  } catch (error) {
    console.error('❌ LM Studio no está disponible:', error instanceof Error ? error.message : 'Unknown error')
    console.log('💡 Asegúrate de tener LM Studio corriendo en http://127.0.0.1:1234')
    return false
  }
}
