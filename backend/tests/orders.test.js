const request = require('supertest');
const app = require('../src/app');
const db = require('../src/db/database');

beforeEach(() => {
  db.exec('DELETE FROM orders');
});

// Helper: insert orders straight into the database (faster than the API)
function insertOrder(productName, dueDate, status = 'Pending') {
  db.prepare(
    'INSERT INTO orders (product_name, quantity, due_date, status) VALUES (?, ?, ?, ?)'
  ).run(productName, 10, dueDate, status);
}

describe('GET /api/orders', () => {
  it('returns an empty page when there are no orders', async () => {
    const res = await request(app).get('/api/orders');

    expect(res.status).toBe(200);
    expect(res.body.data).toEqual([]);
    expect(res.body.pagination).toEqual({
      page: 1,
      limit: 10,
      total: 0,
      totalPages: 0,
    });
  });

  it('returns orders sorted by due date', async () => {
    insertOrder('Later order', '2026-12-20');
    insertOrder('Sooner order', '2026-12-01');

    const res = await request(app).get('/api/orders');

    expect(res.status).toBe(200);
    expect(res.body.data).toHaveLength(2);
    expect(res.body.data[0].productName).toBe('Sooner order');
    expect(res.body.data[0].status).toBe('Pending');
  });

  it('splits orders into pages', async () => {
    // 5 orders, due on Dec 1 to Dec 5
    for (let day = 1; day <= 5; day++) {
      insertOrder(`Order ${day}`, `2026-12-0${day}`);
    }

    const res = await request(app).get('/api/orders?page=2&limit=2');

    expect(res.status).toBe(200);
    expect(res.body.data.map((o) => o.productName)).toEqual(['Order 3', 'Order 4']);
    expect(res.body.pagination).toEqual({
      page: 2,
      limit: 2,
      total: 5,
      totalPages: 3,
    });
  });

  it('returns an empty list for a page past the end', async () => {
    insertOrder('Only order', '2026-12-01');

    const res = await request(app).get('/api/orders?page=5');

    expect(res.status).toBe(200);
    expect(res.body.data).toEqual([]);
    expect(res.body.pagination.total).toBe(1);
  });

  it('counts orders per status across all pages', async () => {
    insertOrder('A', '2026-12-01', 'Pending');
    insertOrder('B', '2026-12-02', 'Pending');
    insertOrder('C', '2026-12-03', 'Completed');

    const res = await request(app).get('/api/orders?limit=1');

    expect(res.body.data).toHaveLength(1);
    expect(res.body.statusCounts).toEqual({
      Pending: 2,
      'In Progress': 0,
      Completed: 1,
    });
  });

  it.each([
    ['page=0'],
    ['page=-1'],
    ['page=abc'],
    ['page=1.5'],
    ['limit=0'],
    ['limit=101'],
  ])('rejects ?%s with 400', async (query) => {
    const res = await request(app).get(`/api/orders?${query}`);

    expect(res.status).toBe(400);
    expect(res.body.errors.length).toBeGreaterThan(0);
  });
});

describe('POST /api/orders', () => {
  const validOrder = {
    productName: 'Steel bolts',
    quantity: 500,
    dueDate: '2026-12-15',
  };

  it('creates an order and returns 201', async () => {
    const res = await request(app).post('/api/orders').send(validOrder);

    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({
      id: expect.any(Number),
      productName: 'Steel bolts',
      quantity: 500,
      dueDate: '2026-12-15',
      status: 'Pending',
    });

    // And it really was saved
    const list = await request(app).get('/api/orders');
    expect(list.body.data).toHaveLength(1);
  });

  it.each([
    ['an empty product name', { productName: '   ' }],
    ['a missing product name', { productName: undefined }],
    ['a negative quantity', { quantity: -5 }],
    ['a zero quantity', { quantity: 0 }],
    ['a decimal quantity', { quantity: 2.5 }],
    ['a text quantity', { quantity: 'abc' }],
    ['an impossible date', { dueDate: '2026-02-30' }],
    ['a badly formatted date', { dueDate: '15/12/2026' }],
  ])('rejects %s with 400', async (_label, override) => {
    const res = await request(app)
      .post('/api/orders')
      .send({ ...validOrder, ...override });

    expect(res.status).toBe(400);
    expect(res.body.errors.length).toBeGreaterThan(0);

    // Nothing should have been saved
    const list = await request(app).get('/api/orders');
    expect(list.body.data).toHaveLength(0);
  });
});

describe('PATCH /api/orders/:id', () => {
  // Helper: create an order through the API and return it
  async function createOrder() {
    const res = await request(app).post('/api/orders').send({
      productName: 'Steel bolts',
      quantity: 500,
      dueDate: '2026-12-15',
    });
    return res.body;
  }

  it('updates the status and returns the updated order', async () => {
    const order = await createOrder();

    const res = await request(app)
      .patch(`/api/orders/${order.id}`)
      .send({ status: 'In Progress' });

    expect(res.status).toBe(200);
    expect(res.body.id).toBe(order.id);
    expect(res.body.status).toBe('In Progress');
  });

  it('returns 404 for an order that does not exist', async () => {
    const res = await request(app)
      .patch('/api/orders/9999')
      .send({ status: 'Completed' });

    expect(res.status).toBe(404);
  });

  it('returns 400 for an unknown status and leaves the order unchanged', async () => {
    const order = await createOrder();

    const res = await request(app)
      .patch(`/api/orders/${order.id}`)
      .send({ status: 'Shipped' });

    expect(res.status).toBe(400);

    const list = await request(app).get('/api/orders');
    expect(list.body.data[0].status).toBe('Pending');
  });

  it('returns 400 for an id that is not a number', async () => {
    const res = await request(app)
      .patch('/api/orders/abc')
      .send({ status: 'Completed' });

    expect(res.status).toBe(400);
  });
});
