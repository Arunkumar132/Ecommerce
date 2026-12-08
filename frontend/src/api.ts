export interface Product {
  id: string;
  name: string;
  description: string;
  category: string;
  unitPrice: number;
  currency: string;
  imageUrl: string;
  imageAlt: string;
}

export interface Money {
  amount: string;
  currency: string;
}

export interface CartLine {
  productId: string;
  name: string;
  unitPrice: Money;
  quantity: number;
  lineTotal: Money;
}

export interface Cart {
  cartId: string;
  items: CartLine[];
  subtotal: Money;
}

export interface CheckoutConfirmation {
  confirmationId: string;
  status: 'SIMULATED';
  items: CartLine[];
  subtotal: Money;
}

interface ProductList {
  items: Product[];
  count: number;
}

interface ApiErrorBody {
  code?: string;
  message?: string;
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`/api/v1${path}`, {
      ...init,
      headers: {
        ...(init?.body ? { 'Content-Type': 'application/json' } : {}),
        ...init?.headers,
      },
    });
  } catch {
    throw new Error('We could not reach the marketplace service. Check that the API is running, then try again.');
  }

  if (!response.ok) {
    let message = `The request could not be completed (${response.status}).`;
    try {
      const body = (await response.json()) as ApiErrorBody;
      if (body.message) message = body.message;
    } catch {
      // Keep the HTTP status message when the server has no JSON error body.
    }
    throw new Error(message);
  }

  if (response.status === 204) return undefined as T;
  return (await response.json()) as T;
}

export const api = {
  listProducts(query = '') {
    const params = query ? `?q=${encodeURIComponent(query)}` : '';
    return request<ProductList>(`/products${params}`);
  },
  getProduct(productId: string) {
    return request<Product>(`/products/${encodeURIComponent(productId)}`);
  },
  createCart() {
    return request<Cart>('/carts', { method: 'POST' });
  },
  getCart(cartId: string) {
    return request<Cart>(`/carts/${encodeURIComponent(cartId)}`);
  },
  addItem(cartId: string, productId: string, quantity: number) {
    return request<Cart>(`/carts/${encodeURIComponent(cartId)}/items`, {
      method: 'POST',
      body: JSON.stringify({ productId, quantity }),
    });
  },
  setQuantity(cartId: string, productId: string, quantity: number) {
    return request<Cart>(`/carts/${encodeURIComponent(cartId)}/items/${encodeURIComponent(productId)}`, {
      method: 'PATCH',
      body: JSON.stringify({ quantity }),
    });
  },
  removeItem(cartId: string, productId: string) {
    return request<void>(`/carts/${encodeURIComponent(cartId)}/items/${encodeURIComponent(productId)}`, {
      method: 'DELETE',
    });
  },
  checkout(cartId: string) {
    return request<CheckoutConfirmation>(`/carts/${encodeURIComponent(cartId)}/checkout`, { method: 'POST' });
  },
};
