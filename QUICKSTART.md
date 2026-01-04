# ⚡ Quick Start Guide - ColdMessages

## 🚀 5-Minute Setup

### Step 1: Install Dependencies (1 min)
```bash
npm install
```

### Step 2: Configure Email (2 min)

1. **Create `.env.local` file** in project root:
```env
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_USER=your-email@gmail.com
EMAIL_PASS=your-app-password
EMAIL_FROM="Your Name <your-email@gmail.com>"
```

2. **Get Gmail App Password**:
   - Go to [Google Account Security](https://myaccount.google.com/security)
   - Enable 2-Factor Authentication
   - Generate App Password for "Mail"
   - Use that password in `EMAIL_PASS`

### Step 3: Configure Search API (2 min)

**Choose ONE option:**

#### Option A: Google Custom Search (Recommended)
1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Create project → Enable "Custom Search API"
3. Create credentials → API Key
4. Go to [Programmable Search Engine](https://programmablesearchengine.google.com/)
5. Create → Search the entire web → Copy Search Engine ID

Add to `.env.local`:
```env
GOOGLE_SEARCH_API_KEY=your-api-key
GOOGLE_SEARCH_ENGINE_ID=your-search-engine-id
```

#### Option B: Bing Search API
1. Go to [Azure Portal](https://portal.azure.com/)
2. Create "Bing Search v7" resource
3. Copy API Key

Add to `.env.local`:
```env
BING_SEARCH_API_KEY=your-bing-api-key
```

### Step 4: Run! (30 seconds)
```bash
npm run dev
```

Visit: **http://localhost:3000/companies**

---

## 🎯 First Use - 3 Simple Steps

### 1️⃣ AUTO-SCRAPE (Blue Section)
- **Niche**: Type "restaurantes" (or any business type)
- **Country**: Leave "Colombia" (or change)
- **Limit**: Leave 20
- Click **"🚀 Iniciar Búsqueda Automática"**

⏱️ Wait 30-60 seconds while system finds companies

### 2️⃣ SELECT COMPANIES (Green Section)
- Review the scraped companies
- Click **"✅ Seleccionar"** on companies you want to email
- Or use **"✅ Seleccionar Todas"** to select all

### 3️⃣ SEND EMAILS (Red Section)
- Customize email subject and text
- Add your portfolio websites (one per line)
- Click **"📧 Enviar a X empresas seleccionadas"**

✅ **Done!** Emails are being sent!

---

## 📧 Email Template Tips

### Use These Placeholders:
- `{company}` → Company name
- `{niche}` → Company niche
- `{website}` → Company website

### Example Template:
```
Hola {company},

Vi su empresa en {niche} y tengo una propuesta especial.

Le ofrezco una página web de prueba GRATIS para {company}.
Sin compromiso, sin costos ocultos.

¿Le interesa ver qué puedo crear para su empresa?

Saludos,
[Tu Nombre]
```

### Add Portfolio Links:
```
https://example1.com
https://example2.com
https://example3.com
```

---

## 🎯 Daily Workflow

```
Morning:
1. Open http://localhost:3000/companies
2. Enter niche: "clínicas dentales"
3. Click Auto-Scrape
4. Wait for results

Afternoon:
5. Review 20 companies found
6. Select 15 good candidates
7. Customize email
8. Send!

Next Day:
9. Try new niche: "ferreterías"
10. Repeat process
```

---

## 🆘 Troubleshooting

### "Failed to auto-scrape"
❌ **Problem**: No search API configured
✅ **Solution**: Add `GOOGLE_SEARCH_API_KEY` or `BING_SEARCH_API_KEY` to `.env.local`

### "No companies found"
❌ **Problem**: Search returned no results
✅ **Solution**: Try different niche, check API quota, verify API key

### "Email sending failed"
❌ **Problem**: Email credentials invalid
✅ **Solution**: Check `EMAIL_USER`, `EMAIL_PASS`, enable "Less secure apps" or use app password

### "No selected companies"
❌ **Problem**: Forgot to select companies
✅ **Solution**: Click "✅ Seleccionar" buttons before sending

---

## 📊 What You Get

After scraping, each company shows:
- ✉️ **Email address**
- 🌐 **Website**
- 📞 **Phone number** (if found)
- 🏷️ **Niche/Industry**
- 🌎 **Country**
- ⏰ **Date scraped**

---

## 🎓 Learn More

- 📖 [SETUP_GUIDE.md](SETUP_GUIDE.md) - Complete documentation
- 📝 [IMPLEMENTATION.md](IMPLEMENTATION.md) - Technical details
- 📄 [README.md](README.md) - Project overview

---

## 🎉 You're Ready!

**Start scraping companies and sending emails in under 5 minutes!**

Questions? Check [SETUP_GUIDE.md](SETUP_GUIDE.md) for detailed help.
