// TODO: export async function getOrders()
// TODO: export async function createOrder(order)
// TODO: export async function updateOrderStatus(id, status)

const BASE_URL = '/api';

// Sends a request, parses the JSON, and throws on errors.
async function request(path, options = {}) {
  const res = await fetch(`${BASE_URL}${path}`, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });

  const data = await res.json().catch(() => null);

  if (!res.ok) {
    const message = data?.errors?.join(', ') || data?.error || `Request failed (${res.status})`;
    throw new Error(message);
  }

  return data;
}

export function getOrders(page = 1, limit = 10) {
  const params = new URLSearchParams({ page, limit });
  return request(`/orders?${params}`);
}

export function createOrder(order) {
  return request('/orders', {
    method: 'POST',
    body: JSON.stringify(order),
  });
}

export function updateOrderStatus(id, status) {
  return request(`/orders/${id}`, {
    method: 'PATCH',
    body: JSON.stringify({ status }),
  });
}

// for AI features
export function parseOrderText(text) {
  return request('/ai/parse-order', {
    method: 'POST',
    body: JSON.stringify({ text }),
  });
}

export function askOrders(question) {
  return request('/ai/ask', {
    method: 'POST',
    body: JSON.stringify({ question }),
  });
}