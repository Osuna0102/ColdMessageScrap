# 🎯 ColdMessages - Visual Workflow

## 📊 System Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                     USER INTERFACE                               │
│  (http://localhost:3000/companies)                              │
├─────────────────────────────────────────────────────────────────┤
│                                                                  │
│  ┌──────────────────────────────────────────────────────────┐  │
│  │  🔍 AUTO-SCRAPE SECTION (Blue)                           │  │
│  │  ┌────────────┐  ┌────────────┐  ┌────────────┐         │  │
│  │  │   Niche    │  │  Country   │  │   Limit    │         │  │
│  │  └────────────┘  └────────────┘  └────────────┘         │  │
│  │  [🚀 Iniciar Búsqueda Automática]                       │  │
│  └──────────────────────────────────────────────────────────┘  │
│                              ↓                                   │
│  ┌──────────────────────────────────────────────────────────┐  │
│  │  📅 SESSION FILTER                                        │  │
│  │  [Dropdown: All sessions or specific session]            │  │
│  └──────────────────────────────────────────────────────────┘  │
│                              ↓                                   │
│  ┌──────────────────────────────────────────────────────────┐  │
│  │  📋 COMPANY MANAGEMENT (Green)                            │  │
│  │  [✅ Select All]  [❌ Deselect All]                       │  │
│  │                                                            │  │
│  │  ┌──────────────────────────────────────────────┐        │  │
│  │  │ Company 1                         [✅ Select] │        │  │
│  │  │ 🌐 website.com                               │        │  │
│  │  │ ✉️ contact@website.com                       │        │  │
│  │  │ 🏷️ Niche: Restaurantes                       │        │  │
│  │  └──────────────────────────────────────────────┘        │  │
│  │  (Repeat for all companies...)                           │  │
│  └──────────────────────────────────────────────────────────┘  │
│                              ↓                                   │
│  ┌──────────────────────────────────────────────────────────┐  │
│  │  ✉️ EMAIL SENDING (Red)                                   │  │
│  │  Subject: [_____________________________]                │  │
│  │  Template: [Use {company}, {niche}...]                   │  │
│  │  Portfolio: [website1.com, website2.com]                 │  │
│  │  [📧 Enviar a X empresas seleccionadas]                  │  │
│  └──────────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────────┘
```

## 🔄 Data Flow

```
┌─────────────┐
│   USER      │
│   INPUT     │
│  (Niche)    │
└──────┬──────┘
       │
       ↓
┌─────────────────────────────────────────────────┐
│  /api/auto-scrape                               │
│  • Creates session ID                           │
│  • Validates input                              │
└──────┬──────────────────────────────────────────┘
       │
       ↓
┌─────────────────────────────────────────────────┐
│  autoSearchCompanies()                          │
│  • Builds search queries                        │
│  • Calls Google/Bing API                        │
│  • Returns list of URLs                         │
└──────┬──────────────────────────────────────────┘
       │
       ↓
┌─────────────────────────────────────────────────┐
│  For each URL:                                  │
│    scrapeCompanyDetails()                       │
│    • Fetch website HTML                         │
│    • Extract: email, phone, name, description   │
│    • Return company object                      │
└──────┬──────────────────────────────────────────┘
       │
       ↓
┌─────────────────────────────────────────────────┐
│  Save to Database (db.json)                     │
│  • Check for duplicates                         │
│  • Add session ID                               │
│  • Set selectedForEmail = false                 │
│  • Update session count                         │
└──────┬──────────────────────────────────────────┘
       │
       ↓
┌─────────────────────────────────────────────────┐
│  Return to UI                                   │
│  • Show success message                         │
│  • Display scraped companies                    │
│  • Enable selection                             │
└─────────────────────────────────────────────────┘
```

## 📧 Email Sending Flow

```
┌─────────────────────────────────────────────────┐
│  User clicks "Send Emails"                      │
└──────┬──────────────────────────────────────────┘
       │
       ↓
┌─────────────────────────────────────────────────┐
│  /api/send-emails                               │
│  • Get selected companies (selectedForEmail=true)│
│  • Filter out contacted companies               │
└──────┬──────────────────────────────────────────┘
       │
       ↓
┌─────────────────────────────────────────────────┐
│  For each selected company:                     │
│  ┌───────────────────────────────────────────┐ │
│  │ 1. Personalize email template             │ │
│  │    Replace {company}, {niche}, {website}  │ │
│  │                                            │ │
│  │ 2. Add portfolio links                     │ │
│  │                                            │ │
│  │ 3. Send via Nodemailer                     │ │
│  │                                            │ │
│  │ 4. Mark as contacted                       │ │
│  │                                            │ │
│  │ 5. Save message to history                 │ │
│  │                                            │ │
│  │ 6. Wait 1000ms (rate limiting)            │ │
│  └───────────────────────────────────────────┘ │
└──────┬──────────────────────────────────────────┘
       │
       ↓
┌─────────────────────────────────────────────────┐
│  Return Results                                 │
│  • Sent count                                   │
│  • Failed count                                 │
│  • Update UI                                    │
└─────────────────────────────────────────────────┘
```

## 🗄️ Database Structure

```
db.json
├── users: []
├── companies: [
│   {
│     id: 1234567890,
│     name: "Restaurante El Sabor",
│     email: "contacto@elsabor.com",
│     phone: "+57 300 123 4567",
│     website: "https://elsabor.com",
│     niche: "restaurantes",
│     country: "Colombia",
│     sessionId: "session_1234567890",
│     selectedForEmail: false,
│     contacted: false,
│     scrapedAt: "2026-01-03T10:30:00.000Z",
│     createdAt: "2026-01-03T10:30:00.000Z",
│     messages: [],
│     userId: 1
│   },
│   ... more companies
│ ],
├── scrapingSessions: [
│   {
│     id: "session_1234567890",
│     niche: "restaurantes",
│     country: "Colombia",
│     companiesCount: 15,
│     createdAt: "2026-01-03T10:30:00.000Z",
│     userId: 1
│   },
│   ... more sessions
│ ],
├── messages: [],
└── webpages: []
```

## 🎯 Selection State Machine

```
┌──────────────┐
│   Company    │
│   Scraped    │
│ selected=false
└──────┬───────┘
       │
       │  User clicks "✅ Seleccionar"
       ↓
┌──────────────┐
│   Company    │
│  Selected    │
│ selected=true │
│ (Green border)
└──────┬───────┘
       │
       │  User clicks "Send Emails"
       ↓
┌──────────────┐
│   Company    │
│  Contacted   │
│contacted=true│
│ (Won't email │
│   again)     │
└──────────────┘
```

## 📊 Session Organization

```
Day 1 - Morning Session
├── session_1704268800000
│   ├── Niche: "restaurantes"
│   ├── Country: "Colombia"
│   ├── Companies: 15
│   └── Date: 2026-01-03 09:00

Day 1 - Afternoon Session  
├── session_1704297600000
│   ├── Niche: "ferreterías"
│   ├── Country: "Colombia"
│   ├── Companies: 18
│   └── Date: 2026-01-03 17:00

Day 2 - Morning Session
├── session_1704355200000
│   ├── Niche: "clínicas"
│   ├── Country: "Colombia"
│   ├── Companies: 12
│   └── Date: 2026-01-04 09:00

Filter dropdown shows:
[All sessions (45 companies)]
[restaurantes - Colombia (2026-01-03) - 15 companies]
[ferreterías - Colombia (2026-01-03) - 18 companies]
[clínicas - Colombia (2026-01-04) - 12 companies]
```

## 🔍 Search API Integration

```
User Input: "restaurantes Colombia"
        ↓
┌─────────────────────────────────────┐
│  Build Search Queries               │
│  1. "restaurantes Colombia          │
│     -site:facebook.com"             │
│  2. "restaurantes en Colombia       │
│     contacto"                       │
│  3. "empresas de restaurantes       │
│     Colombia"                       │
└─────────────┬───────────────────────┘
              │
              ↓
     ┌────────┴────────┐
     │                 │
     ↓                 ↓
┌─────────┐      ┌──────────┐
│ Google  │  OR  │  Bing    │
│ Custom  │      │  Search  │
│ Search  │      │   API    │
└────┬────┘      └────┬─────┘
     │                │
     └────────┬───────┘
              │
              ↓
    Returns list of URLs:
    • https://restaurant1.com
    • https://restaurant2.com
    • https://restaurant3.com
    (Excludes social media)
              │
              ↓
    Scrape each URL
    Extract company data
              │
              ↓
    Return to database
```

## 🎨 UI Color Coding

```
🔵 BLUE Section (Auto-Scrape)
   └─ Action: Start automated search
   
⚪ WHITE Section (Session Filter)
   └─ Action: Filter and organize
   
🟢 GREEN Section (Company Management)
   ├─ Action: Select companies
   └─ Visual: Green border = Selected
   
🔴 RED Section (Email Sending)
   └─ Action: Send to selected companies
```

## ⚡ Performance Flow

```
Single Scrape Session (20 companies):
┌──────────────────────────────────────┐
│ Search API call        : 2-3 seconds │
│ Scrape 20 websites     : 10-15 sec   │
│ (500ms delay each)                   │
│ Save to database       : <1 second   │
│ Return to UI           : <1 second   │
├──────────────────────────────────────┤
│ TOTAL TIME             : ~15-20 sec  │
└──────────────────────────────────────┘

Sending 15 emails:
┌──────────────────────────────────────┐
│ Personalize 15 emails  : <1 second   │
│ Send 15 emails         : 15 seconds  │
│ (1000ms delay each)                  │
│ Update database        : <1 second   │
├──────────────────────────────────────┤
│ TOTAL TIME             : ~16 seconds │
└──────────────────────────────────────┘
```

---

**Visual Workflow Complete! 🎯**

This diagram shows exactly how your automated scraping system works from start to finish.
