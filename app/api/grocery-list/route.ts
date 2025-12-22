import { NextResponse } from 'next/server';
import { getGroceryList } from '@/lib/data-store';

export async function GET() {
  try {
    const list = await getGroceryList();
    return NextResponse.json({ list });
  } catch (error) {
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

