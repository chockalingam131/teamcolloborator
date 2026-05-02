import { NextResponse } from 'next/server';
import { db, firebaseInitError } from '../../../lib/firebaseAdmin';
import { z } from 'zod';

const taskSchema = z.object({
    title: z.string().min(1, 'Title is required').max(200),
    assignee: z.string().email('Invalid email').optional().or(z.literal('')),
    assignedTo: z.string().email('Invalid email').optional().or(z.literal('')),
});

// GET all tasks
// ... (omitting GET for brevity, keeping it unchanged)
export async function GET() {
    if (!db) {
        return NextResponse.json(
            { error: firebaseInitError || 'Database not initialized' },
            { status: 500 }
        );
    }

    try {
        const snapshot = await db.collection('tasks').orderBy('createdAt', 'desc').get();
        const tasks = snapshot.docs.map(doc => ({
            id: doc.id,
            ...doc.data(),
            createdAt: doc.data().createdAt
                ? doc.data().createdAt.toDate().toISOString()
                : new Date().toISOString(),
        }));

        return NextResponse.json({ tasks }, { status: 200 });
    } catch (error) {
        console.error('Error fetching tasks:', error);
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}

// POST new task
export async function POST(request) {
    if (!db) {
        return NextResponse.json(
            { error: firebaseInitError || 'Database not initialized' },
            { status: 500 }
        );
    }

    try {
        const body = await request.json();
        
        // Security: Validate data before processing
        const validation = taskSchema.safeParse(body);
        if (!validation.success) {
            return NextResponse.json({ error: validation.error.errors[0].message }, { status: 400 });
        }

        const { title, assignee, assignedTo } = validation.data;

        const newTask = {
            title,
            assignee: assignee || 'Anonymous',
            assignedTo: assignedTo || assignee || 'Anonymous',
            status: 'Todo',
            createdAt: new Date(),
        };

        const docRef = await db.collection('tasks').add(newTask);

        return NextResponse.json(
            {
                success: true,
                task: { id: docRef.id, ...newTask, createdAt: newTask.createdAt.toISOString() },
            },
            { status: 201 }
        );
    } catch (error) {
        console.error('Error creating task:', error);
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}
