'use client'

import { useState } from 'react'

interface CompanyResult {
  name: string
  website: string
  email?: string
  whatsapp?: string
  score?: number
  needsRedesign?: boolean
  reasons?: string[]
  recommendations?: string[]
}

interface SearchResponse {
  success: boolean
  message: string
  sessionId: string
  stats: {
    totalFound: number
    newCompanies: number
    withEmail: number
    withWhatsApp: number
    averageScore: number
  }
  companies: CompanyResult[]
}

interface SystemStatus {
  lmStudioAvailable: boolean
  lmStudioUrl: string
  googleSearchConfigured: boolean
  recommendations: string[]
}

export default function ColombiaTrendsPage() {
  const [niche, setNiche] = useState('')
  const [limit, setLimit] = useState(20)
  const [useLLM, setUseLLM] = useState(true)
  const [loading, setLoading] = useState(false)
  const [results, setResults] = useState<SearchResponse | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [status, setStatus] = useState<SystemStatus | null>(null)

  // Verificar estado del sistema al cargar
  const checkStatus = async () => {
    try {
      const res = await fetch('/api/colombia-trends')
      const data = await res.json()
      setStatus(data)
    } catch (err) {
      console.error('Error verificando estado:', err)
    }
  }

  // Ejecutar al montar el componente
  useState(() => {
    checkStatus()
  })

  const handleSearch = async (analyzeExisting: boolean = false) => {
    if (!analyzeExisting && !niche.trim()) {
      setError('Por favor ingresa un nicho')
      return
    }

    setLoading(true)
    setError(null)
    setResults(null)

    try {
      const response = await fetch('/api/colombia-trends', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          niche: niche.trim(),
          limit,
          useLLM,
          analyzeExisting
        })
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || 'Error al buscar empresas')
      }

      setResults(data)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error desconocido')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="container mx-auto p-6 max-w-7xl">
      <div className="mb-8">
        <h1 className="text-4xl font-bold mb-2">
          🔥 Tendencias Colombia - Scraping Inteligente
        </h1>
        <p className="text-gray-600">
          Encuentra empresas pequeñas con sitios web antiguos que necesitan rediseño
        </p>
      </div>

      {/* Estado del Sistema */}
      {status && (
        <div className="mb-6 p-4 bg-gray-50 rounded-lg border">
          <h3 className="font-semibold mb-2">📊 Estado del Sistema</h3>
          <div className="space-y-1 text-sm">
            <div className="flex items-center gap-2">
              <span className={status.lmStudioAvailable ? 'text-green-600' : 'text-red-600'}>
                {status.lmStudioAvailable ? '✅' : '❌'}
              </span>
              <span>LM Studio: {status.lmStudioAvailable ? 'Conectado' : 'No disponible'}</span>
            </div>
            <div className="flex items-center gap-2">
              <span className={status.googleSearchConfigured ? 'text-green-600' : 'text-red-600'}>
                {status.googleSearchConfigured ? '✅' : '❌'}
              </span>
              <span>Google Search API: {status.googleSearchConfigured ? 'Configurado' : 'No configurado'}</span>
            </div>
          </div>
          {status.recommendations.length > 0 && (
            <div className="mt-3 p-3 bg-yellow-50 rounded border border-yellow-200">
              <p className="font-semibold text-sm mb-1">💡 Recomendaciones:</p>
              <ul className="text-sm space-y-1">
                {status.recommendations.map((rec, i) => (
                  <li key={i} className="text-yellow-800">• {rec}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}

      {/* Formulario de Búsqueda */}
      <div className="bg-white p-6 rounded-lg shadow-md mb-6">
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-2">
              Nicho / Tipo de Empresa
            </label>
            <input
              type="text"
              value={niche}
              onChange={(e) => setNiche(e.target.value)}
              placeholder="Ej: restaurantes, peluquerías, talleres mecánicos..."
              className="w-full p-3 border rounded-lg focus:ring-2 focus:ring-blue-500"
              disabled={loading}
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-2">
                Límite de Empresas
              </label>
              <input
                type="number"
                value={limit}
                onChange={(e) => setLimit(parseInt(e.target.value) || 20)}
                min={5}
                max={50}
                className="w-full p-3 border rounded-lg"
                disabled={loading}
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">
                Análisis con LLM
              </label>
              <label className="flex items-center gap-2 p-3 border rounded-lg cursor-pointer hover:bg-gray-50">
                <input
                  type="checkbox"
                  checked={useLLM}
                  onChange={(e) => setUseLLM(e.target.checked)}
                  disabled={loading}
                  className="w-5 h-5"
                />
                <span className="text-sm">Usar LM Studio (recomendado)</span>
              </label>
            </div>
          </div>

          <div className="flex gap-3">
            <button
              onClick={() => handleSearch(false)}
              disabled={loading}
              className="flex-1 bg-blue-600 text-white py-3 px-6 rounded-lg font-semibold hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition"
            >
              {loading ? '🔍 Buscando...' : '🚀 Buscar Nuevas Empresas'}
            </button>

            <button
              onClick={() => handleSearch(true)}
              disabled={loading}
              className="flex-1 bg-green-600 text-white py-3 px-6 rounded-lg font-semibold hover:bg-green-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition"
            >
              {loading ? '🔍 Analizando...' : '📊 Analizar Empresas Existentes'}
            </button>

            <button
              onClick={checkStatus}
              disabled={loading}
              className="bg-gray-600 text-white py-3 px-6 rounded-lg font-semibold hover:bg-gray-700 disabled:bg-gray-400 transition"
            >
              🔄
            </button>
          </div>
        </div>
      </div>

      {/* Error */}
      {error && (
        <div className="bg-red-50 border border-red-200 text-red-800 p-4 rounded-lg mb-6">
          <p className="font-semibold">❌ Error</p>
          <p className="text-sm">{error}</p>
        </div>
      )}

      {/* Resultados */}
      {results && (
        <div className="space-y-6">
          {/* Estadísticas */}
          <div className="bg-gradient-to-r from-blue-50 to-green-50 p-6 rounded-lg border">
            <h2 className="text-2xl font-bold mb-4">📊 Resultados</h2>
            <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
              <div className="bg-white p-4 rounded-lg text-center">
                <div className="text-3xl font-bold text-blue-600">{results.stats.totalFound}</div>
                <div className="text-sm text-gray-600">Total Encontradas</div>
              </div>
              <div className="bg-white p-4 rounded-lg text-center">
                <div className="text-3xl font-bold text-green-600">{results.stats.newCompanies}</div>
                <div className="text-sm text-gray-600">Nuevas Empresas</div>
              </div>
              <div className="bg-white p-4 rounded-lg text-center">
                <div className="text-3xl font-bold text-purple-600">{results.stats.withEmail}</div>
                <div className="text-sm text-gray-600">Con Email</div>
              </div>
              <div className="bg-white p-4 rounded-lg text-center">
                <div className="text-3xl font-bold text-orange-600">{results.stats.withWhatsApp}</div>
                <div className="text-sm text-gray-600">Con WhatsApp</div>
              </div>
              <div className="bg-white p-4 rounded-lg text-center">
                <div className="text-3xl font-bold text-red-600">{results.stats.averageScore}</div>
                <div className="text-sm text-gray-600">Score Promedio</div>
              </div>
            </div>
          </div>

          {/* Lista de Empresas */}
          <div>
            <h3 className="text-xl font-bold mb-4">🏢 Empresas Encontradas</h3>
            <div className="space-y-4">
              {results.companies.map((company, index) => (
                <div
                  key={index}
                  className="bg-white p-5 rounded-lg shadow border hover:shadow-lg transition"
                >
                  <div className="flex justify-between items-start mb-3">
                    <div className="flex-1">
                      <h4 className="text-lg font-bold text-gray-800">{company.name}</h4>
                      <a
                        href={company.website}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-blue-600 hover:underline text-sm"
                      >
                        {company.website}
                      </a>
                    </div>
                    {company.score !== undefined && (
                      <div className="text-center">
                        <div className={`text-3xl font-bold ${
                          company.score >= 70 ? 'text-red-600' :
                          company.score >= 40 ? 'text-orange-600' :
                          'text-yellow-600'
                        }`}>
                          {company.score}
                        </div>
                        <div className="text-xs text-gray-600">Score</div>
                      </div>
                    )}
                  </div>

                  <div className="grid grid-cols-2 gap-3 mb-3 text-sm">
                    {company.email && (
                      <div className="flex items-center gap-2">
                        <span>📧</span>
                        <a href={`mailto:${company.email}`} className="text-blue-600 hover:underline">
                          {company.email}
                        </a>
                      </div>
                    )}
                    {company.whatsapp && (
                      <div className="flex items-center gap-2">
                        <span>📱</span>
                        <a
                          href={`https://wa.me/${company.whatsapp.replace(/[^0-9]/g, '')}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-green-600 hover:underline"
                        >
                          {company.whatsapp}
                        </a>
                      </div>
                    )}
                  </div>

                  {company.reasons && company.reasons.length > 0 && (
                    <div className="mb-3">
                      <p className="text-sm font-semibold text-gray-700 mb-1">❌ Problemas detectados:</p>
                      <ul className="text-sm text-gray-600 space-y-1">
                        {company.reasons.map((reason, i) => (
                          <li key={i}>• {reason}</li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {company.recommendations && company.recommendations.length > 0 && (
                    <div>
                      <p className="text-sm font-semibold text-gray-700 mb-1">💡 Recomendaciones:</p>
                      <ul className="text-sm text-green-700 space-y-1">
                        {company.recommendations.map((rec, i) => (
                          <li key={i}>• {rec}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Instrucciones */}
      {!results && !loading && (
        <div className="bg-blue-50 border border-blue-200 p-6 rounded-lg">
          <h3 className="font-semibold text-lg mb-3">📖 Cómo usar esta herramienta</h3>
          <ol className="space-y-2 text-sm">
            <li><strong>1.</strong> Asegúrate de tener LM Studio corriendo en <code>http://localhost:1234</code></li>
            <li><strong>2.</strong> Carga un modelo ligero (recomendado: Llama 3.2 3B, Phi-3 Mini, o Mistral 7B)</li>
            <li><strong>3.</strong> Configura tus API keys de Google Search en <code>.env.local</code></li>
            <li><strong>4.</strong> Ingresa el tipo de empresa que quieres buscar</li>
            <li><strong>5.</strong> Haz clic en "Buscar Nuevas Empresas" para encontrar empresas en tendencias</li>
            <li><strong>6.</strong> O haz clic en "Analizar Empresas Existentes" para revisar las que ya tienes en tu base de datos</li>
          </ol>

          <div className="mt-4 p-4 bg-yellow-50 rounded border border-yellow-200">
            <p className="text-sm font-semibold mb-2">💡 Modelos recomendados para LM Studio:</p>
            <ul className="text-sm space-y-1">
              <li>• <strong>Llama 3.2 3B Instruct</strong> - Rápido y eficiente (~2GB RAM)</li>
              <li>• <strong>Phi-3 Mini 3.8B</strong> - Excelente para clasificación (~2.5GB RAM)</li>
              <li>• <strong>Mistral 7B Instruct</strong> - Mejor calidad pero más pesado (~4GB RAM)</li>
            </ul>
          </div>
        </div>
      )}
    </div>
  )
}
