# ColdMessages - Automated Company Scraping & Cold Email Platform

🚀 A powerful SaaS platform for automatically finding companies in specific niches and sending personalized cold emails offering web development services.

## ✨ Key Features

- **🔍 100% Automated Scraping**: Intelligently searches the internet for companies based on niche and location
- **📅 Session Management**: Organize scraping by date/time for easy daily workflows
- **🎯 Smart Selection**: Select/deselect companies for email campaigns
- **✉️ Personalized Emails**: Auto-personalize emails with company data and portfolio links
- **📊 Contact Tracking**: Track which companies have been contacted
- **🌍 Multi-Country Support**: Search companies in any country (default: Colombia)

## 🚀 Quick Start

```bash
# Install dependencies
npm install

# Configure environment variables
copy .env.example .env.local
# Edit .env.local with your API keys

# Run development server
npm run dev
```

Visit [http://localhost:3000/companies](http://localhost:3000/companies) to start!

## 📖 Complete Documentation

See [SETUP_GUIDE.md](SETUP_GUIDE.md) for:
- Detailed installation instructions
- API configuration guide
- Step-by-step usage tutorial
- Database schema
- API endpoints documentation
- Best practices and tips

## 🔑 Required API Keys

1. **Email**: Gmail SMTP credentials
2. **Scraping**: Google Custom Search API (recommended) OR Bing Search API

See [SETUP_GUIDE.md](SETUP_GUIDE.md) for instructions on obtaining these keys.

## 🎯 Daily Workflow

1. **Scrape**: Enter a niche → Click "Auto-Search" → System finds companies automatically
2. **Select**: Review companies → Select ones to contact
3. **Send**: Customize email → Add portfolio links → Send to selected companies

## 🛠️ Tech Stack

- Next.js 14 + TypeScript
- Tailwind CSS
- LowDB (JSON database)
- Nodemailer
- Google/Bing Search APIs

## 📝 License

ISC

---

**For detailed setup and usage instructions, see [SETUP_GUIDE.md](SETUP_GUIDE.md)**
