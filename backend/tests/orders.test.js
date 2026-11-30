const request = require('supertest');
const app = require('../src/app');
const db = require('../src/db/database');
// each test starts with an empty table
beforeEach(() => {
  db.exec('DELETE FROM orders'); 
});

describe('GET /api/orders', () => {
  it('returns an empty list when there are no orders', async () => {
    const res = await request(app).get('/api/orders');
    expect(res.status).toBe(200);
    expect(res.body).toEqual([]);
  });

  it('returns orders sorted by due date', async () => {
    const insert = db.prepare(
      'INSERT INTO orders (product_name, quantity, due_date) VALUES (?, ?, ?)'
    );
    insert.run('Future order', 10, '2026-12-20');
    insert.run('Sooner order', 5, '2026-12-01');

    const res = await request(app).get('/api/orders');
    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(2);
    expect(res.body[0].productName).toBe('Sooner order');
    expect(res.body[0].status).toBe('Pending');
  });
});
// another one 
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
    const list = await request(app).get('/api/orders');
    expect(list.body).toHaveLength(1);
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
    const list = await request(app).get('/api/orders');
    expect(list.body).toHaveLength(0);
  });
});


//another banger
describe('PATCH /api/orders/:id', () => {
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
    expect(list.body[0].status).toBe('Pending');
  });

  it('returns 400 for an id that is not a number', async () => {
    const res = await request(app)
      .patch('/api/orders/abc')
      .send({ status: 'Completed' });
    expect(res.status).toBe(400);
  });
});