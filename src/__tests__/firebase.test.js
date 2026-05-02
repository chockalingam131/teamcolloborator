import { describe, it, expect, vi } from 'vitest';

// Mock firebase-admin
vi.mock('firebase-admin', () => ({
  default: {
    apps: [],
    initializeApp: vi.fn(),
    credential: {
      cert: vi.fn(),
    },
    firestore: vi.fn(() => ({
      collection: vi.fn(() => ({
        orderBy: vi.fn(() => ({
          get: vi.fn(() => Promise.resolve({ docs: [] })),
        })),
      })),
    })),
  },
}));

describe('Firebase Admin Initialization', () => {
  it('should attempt to initialize if no apps exist', async () => {
    // Import the lib which triggers side effect
    const { db } = await import('../lib/firebaseAdmin');
    expect(db).toBeDefined();
  });
});
