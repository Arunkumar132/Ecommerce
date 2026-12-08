import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import App from './App';
import { api, type Cart, type CartLine, type Product } from './api';

vi.mock('./api', () => ({
  api: {
    listProducts: vi.fn(),
    getProduct: vi.fn(),
    createCart: vi.fn(),
    getCart: vi.fn(),
    addItem: vi.fn(),
    setQuantity: vi.fn(),
    removeItem: vi.fn(),
    checkout: vi.fn(),
  },
}));

const products: Product[] = [
  {
    id: 'p-1001',
    name: 'Everyday Cotton Kurta',
    description: 'Soft cotton for everyday wear.',
    category: 'Clothing',
    unitPrice: 599,
    currency: 'INR',
    imageUrl: '/assets/kurta.webp',
    imageAlt: 'Cotton kurta',
  },
  {
    id: 'p-1002',
    name: 'Canvas Weekend Tote',
    description: 'A roomy tote with reinforced handles.',
    category: 'Accessories',
    unitPrice: 349,
    currency: 'INR',
    imageUrl: '/assets/tote.webp',
    imageAlt: 'Canvas tote',
  },
];

const kurtaLine: CartLine = {
  productId: 'p-1001',
  name: 'Everyday Cotton Kurta',
  unitPrice: { amount: '599.00', currency: 'INR' },
  quantity: 1,
  lineTotal: { amount: '599.00', currency: 'INR' },
};

const emptyCart: Cart = {
  cartId: 'cart-test-1',
  items: [],
  subtotal: { amount: '0', currency: 'INR' },
};

const oneItemCart: Cart = {
  ...emptyCart,
  items: [kurtaLine],
  subtotal: { amount: '599.00', currency: 'INR' },
};

const apiMock = vi.mocked(api);

afterEach(cleanup);

beforeEach(() => {
  vi.resetAllMocks();
  apiMock.listProducts.mockResolvedValue({ items: products, count: products.length });
  apiMock.getProduct.mockImplementation(async (productId) => {
    const product = products.find((item) => item.id === productId);
    if (!product) throw new Error('Product was not found');
    return product;
  });
  apiMock.createCart.mockResolvedValue(emptyCart);
  apiMock.getCart.mockResolvedValue(oneItemCart);
  apiMock.addItem.mockResolvedValue(oneItemCart);
  apiMock.setQuantity.mockResolvedValue({
    ...oneItemCart,
    items: [{ ...kurtaLine, quantity: 2, lineTotal: { amount: '1198.00', currency: 'INR' } }],
    subtotal: { amount: '1198.00', currency: 'INR' },
  });
  apiMock.removeItem.mockResolvedValue(undefined);
  apiMock.checkout.mockResolvedValue({
    confirmationId: 'confirm-test-1234',
    status: 'SIMULATED',
    items: [kurtaLine],
    subtotal: oneItemCart.subtotal,
  });
});

describe('marketplace storefront workflows', () => {
  it('loads mock catalog products and searches to a clear no-results state', async () => {
    apiMock.listProducts.mockImplementation(async (query = '') => {
      const items = query
        ? products.filter((product) => `${product.name} ${product.category} ${product.description}`.toLowerCase().includes(query.toLowerCase()))
        : products;
      return { items, count: items.length };
    });
    render(<App />);

    expect(await screen.findByRole('button', { name: 'View details for Everyday Cotton Kurta' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'View details for Canvas Weekend Tote' })).toBeInTheDocument();

    fireEvent.change(screen.getByRole('searchbox', { name: 'Search the marketplace' }), {
      target: { value: 'not-in-catalog' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Submit product search' }));

    expect(await screen.findByText('No finds for that search')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'See all finds' })).toBeInTheDocument();
    expect(apiMock.listProducts).toHaveBeenLastCalledWith('not-in-catalog');
  });

  it('shows product details and adds the selected product to the basket', async () => {
    render(<App />);
    fireEvent.click(await screen.findByRole('button', { name: 'View details for Everyday Cotton Kurta' }));

    expect(await screen.findByRole('heading', { name: 'Everyday Cotton Kurta' })).toBeInTheDocument();
    expect(screen.getByText('Soft cotton for everyday wear.')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Add to basket' }));

    await waitFor(() => expect(apiMock.addItem).toHaveBeenCalledWith('cart-test-1', 'p-1001', 1));
    expect(screen.getByRole('button', { name: /Open basket/ })).toHaveTextContent('1');
  });

  it('does not offer checkout when the basket is empty', async () => {
    render(<App />);
    fireEvent.click(await screen.findByRole('button', { name: /Open basket/ }));

    expect(await screen.findByRole('heading', { name: /Your basket/ })).toBeInTheDocument();
    expect(screen.getByText('Your basket is taking a little pause')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Confirm mock checkout' })).not.toBeInTheDocument();
    expect(apiMock.checkout).not.toHaveBeenCalled();
  });

  it('updates the cart quantity and displays the recalculated subtotal', async () => {
    render(<App />);
    fireEvent.click(await screen.findByRole('button', { name: 'Add Everyday Cotton Kurta to cart' }));
    await waitFor(() => expect(apiMock.addItem).toHaveBeenCalled());
    fireEvent.click(screen.getByRole('button', { name: /Open basket/ }));

    const quantityGroup = await screen.findByRole('group', { name: 'Quantity for Everyday Cotton Kurta' });
    fireEvent.click(within(quantityGroup).getByRole('button', { name: 'Increase Everyday Cotton Kurta quantity' }));

    await waitFor(() => expect(within(quantityGroup).getByText('2')).toBeInTheDocument());
    expect(apiMock.setQuantity).toHaveBeenCalledWith('cart-test-1', 'p-1001', 2);
    expect(screen.getAllByText(/1,198\.00/)).toHaveLength(2);
  });

  it('removes a cart line and presents an empty basket instead of stale totals', async () => {
    apiMock.getCart
      .mockResolvedValueOnce(oneItemCart)
      .mockResolvedValueOnce(emptyCart);
    render(<App />);
    fireEvent.click(await screen.findByRole('button', { name: 'Add Everyday Cotton Kurta to cart' }));
    await waitFor(() => expect(apiMock.addItem).toHaveBeenCalled());
    fireEvent.click(screen.getByRole('button', { name: /Open basket/ }));
    await screen.findByRole('button', { name: 'Remove' });
    fireEvent.click(screen.getByRole('button', { name: 'Remove' }));

    expect(apiMock.removeItem).toHaveBeenCalledWith('cart-test-1', 'p-1001');
    expect(await screen.findByText('Your basket is taking a little pause')).toBeInTheDocument();
    expect(screen.queryByText(/599\.00/)).not.toBeInTheDocument();
  });

  it('confirms simulated checkout, clears the basket, and does not ask for payment details', async () => {
    apiMock.getCart.mockResolvedValueOnce(oneItemCart).mockResolvedValueOnce(emptyCart);
    render(<App />);
    fireEvent.click(await screen.findByRole('button', { name: 'Add Everyday Cotton Kurta to cart' }));
    await waitFor(() => expect(apiMock.addItem).toHaveBeenCalled());
    fireEvent.click(screen.getByRole('button', { name: /Open basket/ }));
    fireEvent.click(await screen.findByRole('button', { name: 'Confirm mock checkout' }));

    expect(await screen.findByRole('heading', { name: /That.s a lovely choice\./ })).toBeInTheDocument();
    expect(screen.getByText(/SIMULATED CHECKOUT · NO PAYMENT PROCESSED/)).toBeInTheDocument();
    expect(apiMock.checkout).toHaveBeenCalledWith('cart-test-1');
    expect(screen.queryByLabelText(/payment/i)).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Open basket/ }));
    expect(await screen.findByText('Your basket is taking a little pause')).toBeInTheDocument();
  });

  it('shows API failures as errors and allows retry without claiming success', async () => {
    apiMock.listProducts
      .mockRejectedValueOnce(new Error('Marketplace API unavailable'))
      .mockResolvedValueOnce({ items: products, count: products.length });
    render(<App />);

    expect(await screen.findByRole('alert')).toHaveTextContent('Marketplace API unavailable');
    expect(screen.queryByRole('button', { name: 'View details for Everyday Cotton Kurta' })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(await screen.findByRole('button', { name: 'View details for Everyday Cotton Kurta' })).toBeInTheDocument();
  });
});
