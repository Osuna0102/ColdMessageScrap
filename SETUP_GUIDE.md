# 🚀 ColdMessages - Automated Company Scraping & Email System

A powerful SaaS platform for automatically finding companies in specific niches and sending personalized cold emails offering web development services.

## ✨ Features

### 🔍 100% Automated Scraping
- **Intelligent Search**: Automatically finds companies on the internet based on niche and location
- **No Manual Work**: No need to paste links one by one
- **Smart Filtering**: Excludes social media profiles (Facebook, LinkedIn, Instagram)
- **Dual API Support**: Uses Google Custom Search API or Bing Search API
- **Contact Extraction**: Automatically extracts emails and phone numbers from websites

### 📊 Session Management
- **Organized Scraping**: Each scraping run creates a session (timestamp-based)
- **Daily Workflow**: Scrape daily, review companies, send emails
- **Filter by Session**: View companies from specific scraping sessions
- **Historical Tracking**: Keep track of all scraping activities

### 🎯 Company Management
- **Select/Deselect**: Choose which companies receive emails
- **Bulk Actions**: Select or deselect all companies at once
- **Persistent Storage**: Removed companies stay in the database
- **Contact Status**: Track which companies have been contacted

### ✉️ Smart Email System
- **Personalization**: Auto-replace {company}, {niche}, {website} placeholders
- **Portfolio Links**: Include test websites to showcase your work
- **Professional Templates**: HTML email templates with modern design
- **Rate Limiting**: Built-in delays to avoid spam filters
- **Send to Selected Only**: Only emails selected, non-contacted companies

## 🛠️ Tech Stack

- **Framework**: Next.js 14 with App Router
- **Language**: TypeScript
- **Database**: LowDB (JSON-based, perfect for prototyping)
- **Styling**: Tailwind CSS
- **Email**: Nodemailer
- **Scraping**: Axios + Cheerio
- **Search APIs**: Google Custom Search / Bing Search

## 📦 Installation

1. **Clone the repository**
   ```bash
   cd d:\GitHub\ColdMessages
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Configure environment variables**
   ```bash
   # Copy the example file
   copy .env.example .env.local
   
   # Edit .env.local with your credentials
   ```

4. **Required API Keys**:

   ### Email Configuration (Required)
   - Get Gmail App Password: [Google Account Security](https://myaccount.google.com/security)
   - Enable 2FA first, then generate app-specific password
   
   ### Google Custom Search API (Recommended)
   1. Get API Key: [Google Cloud Console](https://console.cloud.google.com/)
      - Create project → Enable Custom Search API → Create credentials
   2. Create Search Engine: [Programmable Search Engine](https://programmablesearchengine.google.com/)
      - Create → Search the entire web → Get Search Engine ID
   
   ### Bing Search API (Alternative)
   - Get API Key: [Microsoft Azure Portal](https://portal.azure.com/)
   - Create Bing Search v7 resource

## 🚀 Usage

### 1. Start Development Server
```bash
npm run dev
```

### 2. Navigate to Companies Page
Open [http://localhost:3000/companies](http://localhost:3000/companies)

### 3. Auto-Scrape Workflow

#### Step 1: Auto-Search
- Enter a **niche** (e.g., "restaurantes", "ferreterías", "clínicas dentales")
- Select **country** (default: Colombia)
- Set **limit** (number of companies to find, default: 20)
- Click **"🚀 Iniciar Búsqueda Automática"**

The system will:
- Search the internet for companies matching your criteria
- Extract website, email, and phone number
- Save them to the database with a session ID
- Skip duplicates automatically

#### Step 2: Review & Select Companies
- Use the **session filter** to view companies from specific dates
- Review the scraped companies list
- Click **"✅ Seleccionar"** on companies you want to email
- Or use **"✅ Seleccionar Todas"** to select all at once
- Use **"❌ Quitar"** to deselect companies

#### Step 3: Send Personalized Emails
- Customize the email **subject** and **text**
- Use placeholders for personalization:
  - `{company}` → Company name
  - `{niche}` → Company niche
  - `{website}` → Company website
- Add **test websites** (one per line) to showcase your portfolio
- Click **"📧 Enviar a X empresas seleccionadas"**

### 4. Daily Routine

```
Day 1:
1. Scrape companies in "restaurantes" niche
2. Review 20 companies
3. Select 15 companies
4. Send personalized emails

Day 2:
1. Scrape companies in "clínicas" niche
2. Review new session
3. Select companies
4. Send emails

Day 3:
1. Filter by previous sessions
2. Select additional companies
3. Send follow-ups
```

## 📁 Project Structure

```
ColdMessages/
├── src/
│   ├── app/
│   │   ├── companies/
│   │   │   └── page.tsx              # Main UI for company management
│   │   ├── api/
│   │   │   ├── auto-scrape/
│   │   │   │   └── route.ts          # Automated scraping endpoint
│   │   │   ├── sessions/
│   │   │   │   └── route.ts          # Session management
│   │   │   ├── companies/
│   │   │   │   ├── route.ts          # CRUD operations
│   │   │   │   ├── toggle-selection/
│   │   │   │   │   └── route.ts      # Single company selection
│   │   │   │   └── bulk-toggle/
│   │   │   │       └── route.ts      # Bulk selection
│   │   │   └── send-emails/
│   │   │       └── route.ts          # Email sending logic
│   │   └── ...
│   └── lib/
│       ├── db.ts                     # Database schema & connection
│       ├── scrape.ts                 # Scraping & search algorithms
│       └── email.ts                  # Email templates & sending
├── .env.example                      # Environment variables template
├── .env.local                        # Your actual credentials (git-ignored)
└── db.json                          # Database file (auto-created)
```

## 🗄️ Database Schema

### Companies Table
```typescript
{
  id: number
  name: string
  email?: string
  phone?: string
  website?: string
  niche?: string
  country?: string
  sessionId?: string
  selectedForEmail: boolean
  contacted: boolean
  scrapedAt?: string
  createdAt: string
  messages: Message[]
  userId: number
}
```

### Sessions Table
```typescript
{
  id: string
  niche: string
  country: string
  companiesCount: number
  createdAt: string
  userId: number
}
```

## 🔧 API Endpoints

### POST /api/auto-scrape
Auto-search and scrape companies
```json
{
  "niche": "restaurantes",
  "country": "Colombia",
  "limit": 20
}
```

### GET /api/sessions
Get all scraping sessions

### GET /api/companies
Get all companies

### POST /api/companies/toggle-selection
Toggle single company selection
```json
{
  "companyId": 123
}
```

### POST /api/companies/bulk-toggle
Bulk toggle selection
```json
{
  "companyIds": [1, 2, 3],
  "selected": true
}
```

### POST /api/send-emails
Send emails to selected companies
```json
{
  "subject": "Propuesta Web",
  "text": "Hola {company}...",
  "testWebsites": ["https://example1.com", "https://example2.com"]
}
```

## 📧 Email Template Variables

Use these in your email text for automatic personalization:

- `{company}` - Company name
- `{niche}` - Company niche/industry
- `{website}` - Company website URL

Example:
```
Hola {company},

Vi que su empresa en {niche} podría beneficiarse de una página web profesional.

Visité {website} y tengo algunas ideas...
```

## 🎨 UI Features

### Auto-Scrape Section (Blue)
- Niche input field
- Country selector
- Limit configuration
- Start button with loading state

### Session Filter (White)
- Dropdown to filter by session
- Shows date, niche, country, and company count

### Company Management (Green)
- Select/Deselect all buttons
- Individual company cards with:
  - Company information (name, website, email, phone)
  - Tags (contacted, selected, niche)
  - Selection toggle button
- Shows selected count

### Email Sending (Red)
- Subject line editor
- Email template with placeholders
- Test websites input
- Send button (shows count of selected companies)

## 🚨 Important Notes

### Rate Limiting
- The scraper includes 500ms delays between requests
- Email sending has 1000ms delays between emails
- Adjust these in the code if needed

### API Quotas
- **Google Custom Search**: 100 queries/day (free tier)
- **Bing Search**: 1000 queries/month (free tier)
- Consider upgrading for production use

### Email Best Practices
- Don't send too many emails at once (risk of being marked as spam)
- Use professional email content
- Include unsubscribe options
- Comply with anti-spam laws (CAN-SPAM, GDPR)

### Data Persistence
- Database is stored in `db.json`
- Backup this file regularly
- Consider migrating to PostgreSQL/MongoDB for production

## 🔐 Security Considerations

1. **Never commit** `.env.local` to git
2. **Keep API keys** secure
3. **Use app-specific passwords** for Gmail
4. **Rate limit** your requests
5. **Comply** with terms of service for search APIs

## 🛣️ Roadmap

- [ ] User authentication system
- [ ] WhatsApp integration
- [ ] Advanced analytics dashboard
- [ ] Email open/click tracking
- [ ] A/B testing for email templates
- [ ] Automatic follow-up sequences
- [ ] Multi-language support
- [ ] Export to CSV functionality
- [ ] Integration with CRM systems

## 📄 License

ISC

## 👨‍💻 Author

Your Company - Web Development Services

## 🐛 Known Issues

- Search APIs have daily quotas (consider implementing caching)
- Phone number extraction may need refinement for different countries
- Some websites block scraping (use proxies for production)

## 💡 Tips for Success

1. **Be Specific with Niches**: "clínicas dentales en Bogotá" works better than just "clínicas"
2. **Review Before Sending**: Always check the scraped data before sending emails
3. **Personalize Templates**: Customize email templates for each niche
4. **Track Results**: Monitor which niches have better response rates
5. **Build Portfolio**: Maintain a collection of test websites for different niches

---

**Need help?** Check the code comments or create an issue in the repository.

**Ready to start?** Run `npm run dev` and visit [http://localhost:3000/companies](http://localhost:3000/companies)!
