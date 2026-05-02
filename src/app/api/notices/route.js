import { NextResponse } from 'next/server';
import { db, firebaseInitError } from '../../../lib/firebaseAdmin';
import { z } from 'zod';

const noticeSchema = z.object({
    title: z.string().min(1, 'Notice title is required').max(150),
    message: z.string().min(1, 'Notice message is required').max(1000),
    author: z.string().email('Invalid author email').optional().or(z.literal('')),
});

// GET /api/notices
// ...
export async function GET() {
    if (!db) {
        return NextResponse.json({ error: firebaseInitError || 'Database not initialized' }, { status: 500 });
    }

    try {
        const snapshot = await db.collection('notices').orderBy('createdAt', 'desc').get();
        const notices = snapshot.docs.map(doc => ({
            id: doc.id,
            ...doc.data(),
            createdAt: doc.data().createdAt
                ? doc.data().createdAt.toDate().toISOString()
                : new Date().toISOString(),
        }));
        return NextResponse.json({ notices }, { status: 200 });
    } catch (error) {
        console.error('Error fetching notices:', error);
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}

/**
 * POST /api/notices
 * Publishes a new notice to the board.
 */
export async function POST(request) {
    if (!db) {
        return NextResponse.json({ error: firebaseInitError || 'Database not initialized' }, { status: 500 });
    }

    try {
        const body = await request.json();
        
        // Security: Validate notice data
        const validation = noticeSchema.safeParse(body);
        if (!validation.success) {
            return NextResponse.json({ error: validation.error.errors[0].message }, { status: 400 });
        }

        const { title, message, author } = validation.data;

        const newNotice = {
            title: title.trim(),
            message: message.trim(),
            author: author || 'Anonymous',
            createdAt: new Date(),
        };

        const docRef = await db.collection('notices').add(newNotice);

        return NextResponse.json({
            success: true,
            notice: { id: docRef.id, ...newNotice, createdAt: newNotice.createdAt.toISOString() },
        }, { status: 201 });
    } catch (error) {
        console.error('Error posting notice:', error);
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}
