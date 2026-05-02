import { describe, it, expect, vi } from 'vitest';

// Mock the dependencies
vi.mock('../lib/firebaseAdmin', () => ({
  db: {
    collection: vi.fn(() => ({
      orderBy: vi.fn(() => ({
        get: vi.fn(() => Promise.resolve({
          docs: [{ id: '1', data: () => ({ title: 'Test Task', status: 'Todo' }) }]
        })),
      })),
      add: vi.fn(() => Promise.resolve({ id: 'new-id' })),
      doc: vi.fn(() => ({
        collection: vi.fn(() => ({
          orderBy: vi.fn(() => ({
            get: vi.fn(() => Promise.resolve({ docs: [] })),
          })),
          add: vi.fn(() => Promise.resolve({ id: 'comment-id' })),
        })),
      })),
    })),
  },
  firebaseInitError: null,
}));

describe('API Route Logic', () => {
  it('GET /api/tasks should return a list of tasks', async () => {
    const { GET } = await import('../app/api/tasks/route');
    const response = await GET();
    const data = await response.json();
    
    expect(response.status).toBe(200);
    expect(data.tasks).toBeDefined();
    expect(data.tasks.length).toBeGreaterThan(0);
  });

  it('POST /api/tasks should validate input and create a task', async () => {
    const { POST } = await import('../app/api/tasks/route');
    
    // Test invalid input
    const invalidReq = { json: () => Promise.resolve({ title: '' }) };
    const invalidRes = await POST(invalidReq);
    expect(invalidRes.status).toBe(400);

    // Test valid input
    const validReq = { json: () => Promise.resolve({ 
        title: 'New Task', 
        assignee: 'test@example.com' 
    }) };
    const validRes = await POST(validReq);
    expect(validRes.status).toBe(201);
    const data = await validRes.json();
    expect(data.success).toBe(true);
  });
});
