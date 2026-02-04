import { JSONFilePreset } from 'lowdb/node'

interface User {
  id: number;
  email: string;
  name?: string;
  createdAt: string;
}

interface Company {
  id: number | string;
  name: string;
  email?: string;
  phone?: string;
  website?: string;
  contacted: boolean;
  interested?: boolean;
  userId?: number;
  messages: Message[];
  webpage?: Webpage;
  createdAt: string;
  niche?: string;
  sessionId?: string;
  selectedForEmail?: boolean;
  selected?: boolean;
  scrapedAt?: string;
  country?: string;
  websiteScore?: number;
  needsRedesign?: boolean;
  reasons?: string[];
  addedAt?: string;
  googleMapsData?: {
    placeId: string;
    rating: number;
    totalReviews: number;
    address: string;
    recentReviewsCount: number;
  };
  whatsapp?: string;
}

interface Message {
  id: number;
  type: string;
  content: string;
  sentAt: string;
  userId: number;
  companyId: number;
}

interface Webpage {
  id: number;
  title: string;
  content: string;
  url: string;
  isTrial: boolean;
  purchased: boolean;
  userId: number;
  companyId?: number;
  createdAt: string;
}

interface ScrapingSession {
  id: string;
  niche: string;
  country: string;
  createdAt: string;
  companiesCount: number;
  userId: number;
}

const defaultData = {
  users: [] as User[],
  companies: [] as Company[],
  messages: [] as Message[],
  webpages: [] as Webpage[],
  scrapingSessions: [] as ScrapingSession[],
}

const db = await JSONFilePreset('db.json', defaultData)

// Add test company if it doesn't exist
const testEmail = 'osuna.alejo@gmail.com'
const testCompanyExists = db.data.companies.some(c => c.email === testEmail)

if (!testCompanyExists) {
  console.log('🧪 Adding test company entry...')
  db.data.companies.push({
    id: 999999,
    name: 'SeaCloud',
    email: testEmail,
    phone: '+57 300 123 4567',
    website: 'https://seacloud.example.com',
    contacted: false,
    interested: false,
    userId: 1,
    messages: [],
    createdAt: new Date().toISOString(),
    niche: 'Test Company',
    sessionId: 'test_session',
    selectedForEmail: false,
    scrapedAt: new Date().toISOString(),
    country: 'Colombia',
    webpage: undefined
  })
  await db.write()
  console.log('✅ Test company added: SeaCloud (osuna.alejo@gmail.com)')
}

export { db }