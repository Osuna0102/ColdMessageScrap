'use client'

import { useState, useEffect } from 'react'

interface Company {
  id: number
  name: string
  email?: string
  phone?: string
  website?: string
  contacted: boolean
  niche?: string
  sessionId?: string
  selectedForEmail: boolean
  scrapedAt?: string
  country?: string
}

interface Session {
  id: string
  niche: string
  country: string
  createdAt: string
  companiesCount: number
}

type Tab = 'scrape' | 'manage' | 'email'

export default function CompaniesPage() {
  const [companies, setCompanies] = useState<Company[]>([])
  const [sessions, setSessions] = useState<Session[]>([])
  const [selectedSessionId, setSelectedSessionId] = useState<string>('all')
  const [activeTab, setActiveTab] = useState<Tab>('scrape')
  
  // Auto-scrape form
  const [niche, setNiche] = useState('')
  const [country, setCountry] = useState('Colombia')
  const [scrapeLimit, setScrapeLimit] = useState(20)
  const [isScraping, setIsScraping] = useState(false)
  
  // Email form
  const [subject, setSubject] = useState('Oferta de Desarrollo Web Profesional')
  const [emailText, setEmailText] = useState(
    'Hola {company},\n\n' +
    'Somos desarrolladores web especializados en {niche}. ' +
    'Notamos que su empresa podría beneficiarse de una presencia web profesional.\n\n' +
    'Le ofrecemos una página web de prueba GRATIS para que vea la calidad de nuestro trabajo. ' +
    'Sin compromiso, sin costos ocultos.\n\n' +
    'Si le gusta, puede adquirirla con opciones de personalización completas.\n\n' +
    'Saludos cordiales'
  )
  const [testWebsites, setTestWebsites] = useState('')
  const [isSending, setIsSending] = useState(false)

  useEffect(() => {
    fetchCompanies()
    fetchSessions()
  }, [])

  const fetchCompanies = async () => {
    const res = await fetch('/api/companies')
    const data = await res.json()
    setCompanies(data)
  }

  const fetchSessions = async () => {
    const res = await fetch('/api/sessions')
    const data = await res.json()
    setSessions(data)
  }

  const handleAutoScrape = async () => {
    if (!niche) {
      alert('Por favor ingrese un nicho')
      return
    }
    
    setIsScraping(true)
    console.log('🚀 Starting auto-scrape...', { niche, country, limit: scrapeLimit })
    
    try {
      const res = await fetch('/api/auto-scrape', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ niche, country, limit: scrapeLimit }),
      })
      
      const result = await res.json()
      console.log('✅ Auto-scrape result:', result)
      
      if (result.success) {
        alert(`✅ ${result.message}`)
        await fetchCompanies()
        await fetchSessions()
        setNiche('')
        setActiveTab('manage') // Switch to manage tab after scraping
      } else {
        console.error('❌ Auto-scrape error:', result)
        alert(`❌ Error: ${result.error}`)
      }
    } catch (error) {
      console.error('❌ Auto-scrape request failed:', error)
      alert('Error al hacer scraping automático')
    } finally {
      setIsScraping(false)
    }
  }

  const toggleCompanySelection = async (companyId: number) => {
    try {
      const res = await fetch('/api/companies/toggle-selection', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ companyId }),
      })
      
      if (res.ok) {
        await fetchCompanies()
      }
    } catch (error) {
      console.error('Error toggling selection:', error)
    }
  }

  const selectAllInView = async (selected: boolean) => {
    const companyIds = filteredCompanies.map(c => c.id)
    console.log(`${selected ? '✅ Selecting' : '❌ Deselecting'} ${companyIds.length} companies`)
    
    try {
      await fetch('/api/companies/bulk-toggle', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ companyIds, selected }),
      })
      await fetchCompanies()
    } catch (error) {
      console.error('Error bulk toggling:', error)
    }
  }

  const sendEmailsToSelected = async () => {
    const selectedCount = companies.filter(c => c.selectedForEmail && !c.contacted).length
    
    if (selectedCount === 0) {
      alert('No hay empresas seleccionadas para enviar emails')
      return
    }
    
    if (!confirm(`¿Enviar emails a ${selectedCount} empresas?`)) {
      return
    }
    
    setIsSending(true)
    console.log(`📧 Sending emails to ${selectedCount} companies...`)
    
    try {
      const testWebsitesList = testWebsites.split('\n').map(w => w.trim()).filter(w => w)
      
      const res = await fetch('/api/send-emails', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          subject, 
          text: emailText,
          testWebsites: testWebsitesList 
        }),
      })
      
      const result = await res.json()
      console.log('✅ Email sending result:', result)
      
      if (result.success) {
        alert(`✅ ${result.message}`)
        await fetchCompanies()
      } else {
        alert(`❌ Error: ${result.error}`)
      }
    } catch (error) {
      console.error('❌ Email sending failed:', error)
      alert('Error al enviar emails')
    } finally {
      setIsSending(false)
    }
  }

  const filteredCompanies = selectedSessionId === 'all' 
    ? companies 
    : companies.filter(c => c.sessionId === selectedSessionId)

  const selectedCompanies = filteredCompanies.filter(c => c.selectedForEmail)
  const uncontactedSelected = selectedCompanies.filter(c => !c.contacted)

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900">
      {/* Header */}
      <div className="bg-slate-900/50 backdrop-blur-lg border-b border-slate-700/50 sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-white flex items-center gap-3">
                🚀 <span className="bg-gradient-to-r from-purple-400 to-pink-600 bg-clip-text text-transparent">ColdMessages</span>
              </h1>
              <p className="text-slate-400 text-sm mt-1">Automated Company Scraping & Email Marketing</p>
            </div>
            <div className="flex items-center gap-4 text-sm">
              <div className="bg-slate-800/50 px-4 py-2 rounded-lg border border-slate-700/50">
                <span className="text-slate-400">Total:</span>
                <span className="ml-2 text-white font-semibold">{companies.length}</span>
              </div>
              <div className="bg-purple-600/20 px-4 py-2 rounded-lg border border-purple-500/30">
                <span className="text-purple-300">Selected:</span>
                <span className="ml-2 text-white font-semibold">{uncontactedSelected.length}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Tabs Navigation */}
        <div className="flex gap-2 mb-6">
          <button
            onClick={() => setActiveTab('scrape')}
            className={`flex-1 py-4 px-6 rounded-xl font-semibold transition-all ${
              activeTab === 'scrape'
                ? 'bg-gradient-to-r from-blue-600 to-blue-700 text-white shadow-lg shadow-blue-500/50'
                : 'bg-slate-800/50 text-slate-400 hover:bg-slate-800 border border-slate-700/50'
            }`}
          >
            <div className="flex items-center justify-center gap-2">
              <span className="text-2xl">🔍</span>
              <span>Auto-Scrape</span>
            </div>
          </button>
          
          <button
            onClick={() => setActiveTab('manage')}
            className={`flex-1 py-4 px-6 rounded-xl font-semibold transition-all ${
              activeTab === 'manage'
                ? 'bg-gradient-to-r from-emerald-600 to-emerald-700 text-white shadow-lg shadow-emerald-500/50'
                : 'bg-slate-800/50 text-slate-400 hover:bg-slate-800 border border-slate-700/50'
            }`}
          >
            <div className="flex items-center justify-center gap-2">
              <span className="text-2xl">📋</span>
              <span>Manage Companies ({filteredCompanies.length})</span>
            </div>
          </button>
          
          <button
            onClick={() => setActiveTab('email')}
            className={`flex-1 py-4 px-6 rounded-xl font-semibold transition-all ${
              activeTab === 'email'
                ? 'bg-gradient-to-r from-rose-600 to-rose-700 text-white shadow-lg shadow-rose-500/50'
                : 'bg-slate-800/50 text-slate-400 hover:bg-slate-800 border border-slate-700/50'
            }`}
          >
            <div className="flex items-center justify-center gap-2">
              <span className="text-2xl">✉️</span>
              <span>Send Emails</span>
            </div>
          </button>
        </div>

        {/* Tab Content */}
        <div className="space-y-6">
          {/* AUTO-SCRAPE TAB */}
          {activeTab === 'scrape' && (
            <div className="bg-slate-800/50 backdrop-blur-lg rounded-2xl border border-slate-700/50 p-8 shadow-xl">
              <div className="flex items-center gap-3 mb-6">
                <div className="w-12 h-12 bg-blue-600/20 rounded-xl flex items-center justify-center">
                  <span className="text-2xl">🔍</span>
                </div>
                <div>
                  <h2 className="text-2xl font-bold text-white">Automated Company Search</h2>
                  <p className="text-slate-400 text-sm">Find companies automatically based on niche and location</p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-2">Niche / Industry</label>
                  <input
                    type="text"
                    placeholder="e.g., restaurantes, ferreterías, clínicas"
                    value={niche}
                    onChange={(e) => setNiche(e.target.value)}
                    className="w-full bg-slate-900/50 border border-slate-700 text-white placeholder-slate-500 rounded-xl px-4 py-3 focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-2">Country</label>
                  <input
                    type="text"
                    placeholder="Colombia"
                    value={country}
                    onChange={(e) => setCountry(e.target.value)}
                    className="w-full bg-slate-900/50 border border-slate-700 text-white placeholder-slate-500 rounded-xl px-4 py-3 focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-2">Limit</label>
                  <input
                    type="number"
                    placeholder="20"
                    value={scrapeLimit}
                    onChange={(e) => setScrapeLimit(parseInt(e.target.value))}
                    className="w-full bg-slate-900/50 border border-slate-700 text-white placeholder-slate-500 rounded-xl px-4 py-3 focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
                  />
                </div>
              </div>

              <button
                onClick={handleAutoScrape}
                disabled={isScraping}
                className={`w-full py-4 rounded-xl font-bold text-lg transition-all ${
                  isScraping
                    ? 'bg-slate-700 text-slate-400 cursor-not-allowed'
                    : 'bg-gradient-to-r from-blue-600 to-purple-600 text-white hover:from-blue-500 hover:to-purple-500 shadow-lg hover:shadow-xl'
                }`}
              >
                {isScraping ? (
                  <span className="flex items-center justify-center gap-2">
                    <svg className="animate-spin h-5 w-5" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    Searching Companies...
                  </span>
                ) : (
                  '🚀 Start Automated Search'
                )}
              </button>

              <div className="mt-6 p-4 bg-blue-600/10 border border-blue-500/20 rounded-xl">
                <p className="text-blue-300 text-sm">
                  💡 <strong>Tip:</strong> The system will automatically search Google for companies matching your criteria, extract contact information, and save them to your database. Check the browser console for detailed logs.
                </p>
              </div>
            </div>
          )}

          {/* MANAGE COMPANIES TAB */}
          {activeTab === 'manage' && (
            <>
              {/* Session Filter */}
              <div className="bg-slate-800/50 backdrop-blur-lg rounded-2xl border border-slate-700/50 p-6 shadow-xl">
                <label className="block text-sm font-medium text-slate-300 mb-3">Filter by Session</label>
                <select
                  value={selectedSessionId}
                  onChange={(e) => setSelectedSessionId(e.target.value)}
                  className="w-full bg-slate-900/50 border border-slate-700 text-white rounded-xl px-4 py-3 focus:ring-2 focus:ring-emerald-500 focus:border-transparent transition-all"
                >
                  <option value="all">All Sessions ({companies.length} companies)</option>
                  {sessions.map(session => (
                    <option key={session.id} value={session.id}>
                      {session.niche} - {session.country} ({new Date(session.createdAt).toLocaleDateString()}) - {session.companiesCount} companies
                    </option>
                  ))}
                </select>
              </div>

              {/* Company List */}
              <div className="bg-slate-800/50 backdrop-blur-lg rounded-2xl border border-slate-700/50 p-6 shadow-xl">
                <div className="flex justify-between items-center mb-6">
                  <div>
                    <h3 className="text-xl font-bold text-white">Companies</h3>
                    <p className="text-slate-400 text-sm">{uncontactedSelected.length} selected for email campaign</p>
                  </div>
                  <div className="flex gap-2">
                    <button
                      onClick={() => selectAllInView(true)}
                      className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg font-medium transition-all"
                    >
                      ✅ Select All
                    </button>
                    <button
                      onClick={() => selectAllInView(false)}
                      className="px-4 py-2 bg-slate-700 hover:bg-slate-600 text-white rounded-lg font-medium transition-all"
                    >
                      ❌ Deselect All
                    </button>
                  </div>
                </div>

                <div className="space-y-3 max-h-[600px] overflow-y-auto pr-2 custom-scrollbar">
                  {filteredCompanies.map((company) => (
                    <div
                      key={company.id}
                      className={`p-4 rounded-xl border-2 transition-all ${
                        company.selectedForEmail
                          ? 'bg-emerald-600/10 border-emerald-500/50 shadow-lg shadow-emerald-500/20'
                          : 'bg-slate-900/50 border-slate-700/50 hover:border-slate-600'
                      } ${company.contacted ? 'opacity-60' : ''}`}
                    >
                      <div className="flex justify-between items-start gap-4">
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-2">
                            <h4 className="text-lg font-semibold text-white">{company.name}</h4>
                            {company.selectedForEmail && (
                              <span className="px-2 py-1 bg-emerald-500/20 text-emerald-300 text-xs font-medium rounded-full">
                                SELECTED
                              </span>
                            )}
                            {company.contacted && (
                              <span className="px-2 py-1 bg-blue-500/20 text-blue-300 text-xs font-medium rounded-full">
                                CONTACTED
                              </span>
                            )}
                          </div>
                          <div className="space-y-1 text-sm">
                            {company.website && (
                              <p className="text-slate-300">
                                <span className="text-slate-500">🌐</span> {company.website}
                              </p>
                            )}
                            {company.email && (
                              <p className="text-slate-300">
                                <span className="text-slate-500">📧</span> {company.email}
                              </p>
                            )}
                            {company.phone && (
                              <p className="text-slate-300">
                                <span className="text-slate-500">📞</span> {company.phone}
                              </p>
                            )}
                            {company.niche && (
                              <p className="text-slate-300">
                                <span className="text-slate-500">🏷️</span> {company.niche}
                              </p>
                            )}
                          </div>
                        </div>
                        <button
                          onClick={() => toggleCompanySelection(company.id)}
                          className={`px-6 py-2 rounded-lg font-medium transition-all whitespace-nowrap ${
                            company.selectedForEmail
                              ? 'bg-red-600 hover:bg-red-700 text-white'
                              : 'bg-emerald-600 hover:bg-emerald-700 text-white'
                          }`}
                        >
                          {company.selectedForEmail ? '❌ Remove' : '✅ Select'}
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}

          {/* EMAIL TAB */}
          {activeTab === 'email' && (
            <div className="bg-slate-800/50 backdrop-blur-lg rounded-2xl border border-slate-700/50 p-8 shadow-xl">
              <div className="flex items-center gap-3 mb-6">
                <div className="w-12 h-12 bg-rose-600/20 rounded-xl flex items-center justify-center">
                  <span className="text-2xl">✉️</span>
                </div>
                <div>
                  <h2 className="text-2xl font-bold text-white">Email Campaign</h2>
                  <p className="text-slate-400 text-sm">Send personalized emails to selected companies</p>
                </div>
              </div>

              <div className="space-y-4 mb-6">
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-2">Email Subject</label>
                  <input
                    type="text"
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    className="w-full bg-slate-900/50 border border-slate-700 text-white placeholder-slate-500 rounded-xl px-4 py-3 focus:ring-2 focus:ring-rose-500 focus:border-transparent transition-all"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-2">
                    Email Template
                    <span className="ml-2 text-xs text-slate-500">(Use {'{company}'}, {'{niche}'}, {'{website}'} for personalization)</span>
                  </label>
                  <textarea
                    value={emailText}
                    onChange={(e) => setEmailText(e.target.value)}
                    className="w-full bg-slate-900/50 border border-slate-700 text-white placeholder-slate-500 rounded-xl px-4 py-3 focus:ring-2 focus:ring-rose-500 focus:border-transparent transition-all"
                    rows={8}
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-2">Portfolio Websites (one per line)</label>
                  <textarea
                    value={testWebsites}
                    onChange={(e) => setTestWebsites(e.target.value)}
                    placeholder="https://example1.com&#10;https://example2.com"
                    className="w-full bg-slate-900/50 border border-slate-700 text-white placeholder-slate-500 rounded-xl px-4 py-3 focus:ring-2 focus:ring-rose-500 focus:border-transparent transition-all"
                    rows={4}
                  />
                </div>
              </div>

              <button
                onClick={sendEmailsToSelected}
                disabled={isSending || uncontactedSelected.length === 0}
                className={`w-full py-4 rounded-xl font-bold text-lg transition-all ${
                  isSending || uncontactedSelected.length === 0
                    ? 'bg-slate-700 text-slate-400 cursor-not-allowed'
                    : 'bg-gradient-to-r from-rose-600 to-pink-600 text-white hover:from-rose-500 hover:to-pink-500 shadow-lg hover:shadow-xl'
                }`}
              >
                {isSending ? (
                  <span className="flex items-center justify-center gap-2">
                    <svg className="animate-spin h-5 w-5" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    Sending Emails...
                  </span>
                ) : (
                  `📧 Send to ${uncontactedSelected.length} Selected ${uncontactedSelected.length === 1 ? 'Company' : 'Companies'}`
                )}
              </button>

              {uncontactedSelected.length === 0 && (
                <div className="mt-4 p-4 bg-amber-600/10 border border-amber-500/20 rounded-xl">
                  <p className="text-amber-300 text-sm">
                    ⚠️ No companies selected. Go to the "Manage Companies" tab to select companies for your email campaign.
                  </p>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      <style jsx>{`
        .custom-scrollbar::-webkit-scrollbar {
          width: 8px;
        }
        .custom-scrollbar::-webkit-scrollbar-track {
          background: rgba(51, 65, 85, 0.3);
          border-radius: 10px;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb {
          background: rgba(100, 116, 139, 0.5);
          border-radius: 10px;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover {
          background: rgba(100, 116, 139, 0.7);
        }
      `}</style>
    </div>
  )
}
