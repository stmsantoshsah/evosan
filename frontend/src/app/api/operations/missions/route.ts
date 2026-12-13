import { NextRequest, NextResponse } from 'next/server';
import mongoose from 'mongoose';
import dbConnect from '@/lib/db';

export async function GET(_req: NextRequest) {
  try {
    const db = (await dbConnect()).connection.db;
    const missions = await db.collection('missions').find({}).sort({ dueDate: 1 }).toArray();
    return NextResponse.json({ success: true, data: missions });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Failed to fetch missions';
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const db = (await dbConnect()).connection.db;

    const newMission = {
      ...body,
      isCompleted: false,
      createdAt: new Date().toISOString(),
    };

    const result = await db.collection('missions').insertOne(newMission);
    return NextResponse.json({ success: true, data: { ...newMission, _id: result.insertedId } });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Failed to create mission';
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const body = await req.json();
    const { id, isCompleted } = body;

    if (!id || !mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json({ success: false, error: 'Invalid mission ID' }, { status: 400 });
    }

    const db = (await dbConnect()).connection.db;

    await db.collection('missions').updateOne(
      { _id: new mongoose.Types.ObjectId(id) },
      {
        $set: {
          isCompleted,
          completedAt: isCompleted ? new Date().toISOString() : null,
        },
      }
    );

    return NextResponse.json({ success: true });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Failed to update mission';
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const id = req.nextUrl.searchParams.get('id');
    if (!id || !mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json({ success: false, error: 'Invalid mission ID' }, { status: 400 });
    }

    const db = (await dbConnect()).connection.db;
    await db.collection('missions').deleteOne({ _id: new mongoose.Types.ObjectId(id) });

    return NextResponse.json({ success: true });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Failed to delete mission';
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
