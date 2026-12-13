import { NextRequest, NextResponse } from 'next/server';
import mongoose from 'mongoose';
import dbConnect from '@/lib/db';

export async function GET(_req: NextRequest) {
  try {
    const db = (await dbConnect()).connection.db;
    const codex = await db
      .collection('codex')
      .find({})
      .sort({ pinned: -1, createdAt: -1 })
      .toArray();
    return NextResponse.json({ success: true, data: codex });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Failed to fetch codex';
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const db = (await dbConnect()).connection.db;

    const newEntry = {
      ...body,
      pinned: Boolean(body.pinned),
      createdAt: new Date().toISOString(),
    };

    const result = await db.collection('codex').insertOne(newEntry);
    return NextResponse.json({ success: true, data: { ...newEntry, _id: result.insertedId } });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Failed to create codex entry';
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const body = await req.json();
    const { id, ...updates } = body;

    if (!id || !mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json({ success: false, error: 'Invalid entry ID' }, { status: 400 });
    }

    const db = (await dbConnect()).connection.db;
    await db
      .collection('codex')
      .updateOne(
        { _id: new mongoose.Types.ObjectId(id) },
        { $set: { ...updates, updatedAt: new Date().toISOString() } }
      );

    return NextResponse.json({ success: true });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Failed to update codex entry';
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const id = req.nextUrl.searchParams.get('id');
    if (!id || !mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json({ success: false, error: 'Invalid entry ID' }, { status: 400 });
    }

    const db = (await dbConnect()).connection.db;
    await db.collection('codex').deleteOne({ _id: new mongoose.Types.ObjectId(id) });

    return NextResponse.json({ success: true });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Failed to delete codex entry';
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
