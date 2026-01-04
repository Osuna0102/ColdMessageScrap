import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';

export async function GET() {
  try {
    return NextResponse.json(db.data.companies);
  } catch (error) {
    return NextResponse.json({ error: 'Failed to fetch companies' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { name, email, phone, website, niche, country } = body;

    const newCompany = {
      id: Date.now(),
      name,
      email,
      phone,
      website,
      contacted: false,
      interested: null,
      userId: 1, // TODO: get from auth
      messages: [],
      createdAt: new Date().toISOString(),
      niche,
      selectedForEmail: false,
      scrapedAt: new Date().toISOString(),
      country,
    };

    db.data.companies.push(newCompany);
    await db.write();

    return NextResponse.json(newCompany, { status: 201 });
  } catch (error) {
    return NextResponse.json({ error: 'Failed to create company' }, { status: 500 });
  }
}