import { NextRequest, NextResponse } from 'next/server';
import mongoose from 'mongoose';
import dbConnect from '@/lib/db';

export async function GET(_req: NextRequest) {
  try {
    const db = (await dbConnect()).connection.db;
    const archives = await db.collection('archives').find({}).sort({ createdAt: -1 }).toArray();
    return NextResponse.json({ success: true, data: archives });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Failed to fetch archives';
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const db = (await dbConnect()).connection.db;

    const newArchive = {
      ...body,
      createdAt: new Date().toISOString(),
    };

    const result = await db.collection('archives').insertOne(newArchive);
    return NextResponse.json({ success: true, data: { ...newArchive, _id: result.insertedId } });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Failed to create archive';
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const id = req.nextUrl.searchParams.get('id');
    if (!id || !mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json({ success: false, error: 'Invalid archive ID' }, { status: 400 });
    }

    const db = (await dbConnect()).connection.db;
    await db.collection('archives').deleteOne({ _id: new mongoose.Types.ObjectId(id) });

    return NextResponse.json({ success: true });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Failed to delete archive';
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
