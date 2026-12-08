import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { api, type Cart, type CartLine, type CheckoutConfirmation, type Product } from './api';
import ProductArtwork from './ProductArtwork';

type Page = 'catalog' | 'detail' | 'cart' | 'confirmation';

function formatMoney(money: { amount: string | number; currency: string }) {
  const amount = Number(money.amount);
  try {
    return new Intl.NumberFormat('en-IN', { style: 'currency', currency: money.currency }).format(amount);
  } catch {
    return `${money.currency} ${amount.toFixed(2)}`;
  }
}

function ProductCard({ product, onOpen, onAdd, busy }: {
  product: Product;
  onOpen: () => void;
  onAdd: () => void;
  busy: boolean;
}) {
  return (
    <article className="product-card">
      <button className="product-open" type="button" onClick={onOpen} aria-label={`View details for ${product.name}`}>
        <span className="product-visual"><ProductArtwork product={product} /></span>
        <span className="product-card-copy">
          <span className="eyebrow">{product.category}</span>
          <span className="product-name">{product.name}</span>
          <span className="product-price">{formatMoney({ amount: product.unitPrice, currency: product.currency })}</span>
        </span>
      </button>
      <button className="quick-add" type="button" onClick={onAdd} disabled={busy} aria-label={`Add ${product.name} to cart`}>
        {busy ? 'Adding…' : <><span aria-hidden="true">＋</span> Add</>}
      </button>
    </article>
  );
}

function CartRow({ line, busy, onQuantity, onRemove }: {
  line: CartLine;
  busy: boolean;
  onQuantity: (quantity: number) => void;
  onRemove: () => void;
}) {
  return (
    <article className="cart-row">
      <div className="cart-row-art"><ProductArtwork product={{ id: line.productId, name: line.name }} /></div>
      <div className="cart-row-info">
        <span className="eyebrow">Everyday find</span>
        <h3>{line.name}</h3>
        <p>{formatMoney(line.unitPrice)} each</p>
        <div className="cart-row-actions">
          <div className="quantity-control" role="group" aria-label={`Quantity for ${line.name}`}>
            <button type="button" aria-label={`Decrease ${line.name} quantity`} disabled={busy || line.quantity <= 1} onClick={() => onQuantity(line.quantity - 1)}>−</button>
            <span aria-live="polite" aria-atomic="true">{line.quantity}</span>
            <button type="button" aria-label={`Increase ${line.name} quantity`} disabled={busy} onClick={() => onQuantity(line.quantity + 1)}>＋</button>
          </div>
          <button className="text-button remove-button" type="button" disabled={busy} onClick={onRemove}>Remove</button>
        </div>
      </div>
      <strong className="line-total">{formatMoney(line.lineTotal)}</strong>
    </article>
  );
}

function OrderSummary({ cart, busy, onCheckout }: { cart: Cart; busy: boolean; onCheckout: () => void }) {
  const itemCount = cart.items.reduce((total, line) => total + line.quantity, 0);
  return (
    <aside className="order-summary" aria-label="Order summary">
      <h2>Order summary</h2>
      <div className="summary-row"><span>Items ({itemCount})</span><span>{formatMoney(cart.subtotal)}</span></div>
      <div className="summary-row"><span>Delivery</span><span className="included">Included</span></div>
      <div className="summary-divider" />
      <div className="summary-row summary-total"><span>Subtotal</span><strong>{formatMoney(cart.subtotal)}</strong></div>
      <p className="mock-note"><span aria-hidden="true">✳</span> A prototype order — no payment will be taken.</p>
      <button className="button button-primary checkout-button" type="button" onClick={onCheckout} disabled={busy || itemCount === 0}>
        {busy ? 'Confirming…' : 'Confirm mock checkout'} <span aria-hidden="true">→</span>
      </button>
    </aside>
  );
}

export default function App() {
  const [page, setPage] = useState<Page>('catalog');
  const [products, setProducts] = useState<Product[]>([]);
  const [loadingCatalog, setLoadingCatalog] = useState(true);
  const [searchInput, setSearchInput] = useState('');
  const [appliedQuery, setAppliedQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState('All finds');
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [selectedProductId, setSelectedProductId] = useState<string | null>(null);
  const [cartId, setCartId] = useState<string | null>(null);
  const [cart, setCart] = useState<Cart | null>(null);
  const [busy, setBusy] = useState(false);
  const [busyProductId, setBusyProductId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [confirmation, setConfirmation] = useState<CheckoutConfirmation | null>(null);
  const [notice, setNotice] = useState('');

  const loadProducts = useCallback(async (query = '') => {
    setLoadingCatalog(true);
    setError(null);
    try {
      const result = await api.listProducts(query);
      setProducts(result.items);
      setAppliedQuery(query);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Products could not be loaded.');
    } finally {
      setLoadingCatalog(false);
    }
  }, []);

  useEffect(() => {
    void loadProducts();
  }, [loadProducts]);

  const categories = useMemo(() => ['All finds', ...new Set(products.map((product) => product.category))], [products]);
  const visibleProducts = useMemo(() => activeCategory === 'All finds'
    ? products
    : products.filter((product) => product.category === activeCategory), [activeCategory, products]);
  const cartCount = cart?.items.reduce((total, line) => total + line.quantity, 0) ?? 0;

  async function openProduct(productId: string) {
    setPage('detail');
    setSelectedProductId(productId);
    setSelectedProduct(null);
    setError(null);
    try {
      setSelectedProduct(await api.getProduct(productId));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Product details could not be loaded.');
    }
  }

  async function openCart() {
    setPage('cart');
    setError(null);
    if (!cartId) {
      setCart(null);
      return;
    }
    setBusy(true);
    try {
      setCart(await api.getCart(cartId));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Your cart could not be loaded.');
    } finally {
      setBusy(false);
    }
  }

  async function addToCart(product: Product) {
    setBusy(true);
    setBusyProductId(product.id);
    setError(null);
    setNotice('');
    try {
      let id = cartId;
      if (!id) {
        const created = await api.createCart();
        id = created.cartId;
        setCartId(id);
        setCart(created);
      }
      const updated = await api.addItem(id, product.id, 1);
      setCart(updated);
      setNotice(`${product.name} added to your basket.`);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'The item could not be added. Please try again.');
    } finally {
      setBusy(false);
      setBusyProductId(null);
    }
  }

  async function updateQuantity(productId: string, quantity: number) {
    if (!cartId || quantity < 1) return;
    setBusy(true);
    setError(null);
    try {
      setCart(await api.setQuantity(cartId, productId, quantity));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'The quantity could not be changed.');
    } finally {
      setBusy(false);
    }
  }

  async function removeItem(productId: string) {
    if (!cartId) return;
    setBusy(true);
    setError(null);
    try {
      await api.removeItem(cartId, productId);
      setCart(await api.getCart(cartId));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'The item could not be removed.');
    } finally {
      setBusy(false);
    }
  }

  async function checkout() {
    if (!cartId || !cart || cart.items.length === 0) return;
    setBusy(true);
    setError(null);
    try {
      const result = await api.checkout(cartId);
      setConfirmation(result);
      setCart({ ...cart, items: [], subtotal: { amount: '0', currency: result.subtotal.currency } });
      setPage('confirmation');
      setNotice('Your mock order is confirmed. No payment was taken.');
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Checkout could not be completed. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  function handleSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setActiveCategory('All finds');
    void loadProducts(searchInput.trim());
  }

  function clearSearch() {
    setSearchInput('');
    setActiveCategory('All finds');
    void loadProducts();
  }

  function retryCurrentPage() {
    setError(null);
    if (page === 'catalog') void loadProducts(appliedQuery);
    else if (page === 'detail' && selectedProductId) void openProduct(selectedProductId);
    else if (page === 'cart') void openCart();
  }

  function showCatalog() {
    setPage('catalog');
    setSelectedProduct(null);
    setSelectedProductId(null);
    setError(null);
  }

  return (
    <div className="app-shell">
      <div className="announcement"><span>Little finds, big joy.</span><span>Thoughtful things for everyday living</span></div>
      <header className="site-header">
        <button className="wordmark" type="button" onClick={showCatalog} aria-label="Kora Market home">
          <span className="brand-mark" aria-hidden="true"><span /></span>
          <span>kora<span className="wordmark-light">market</span></span>
        </button>
        <form className="search-form" role="search" onSubmit={handleSearch}>
          <label className="sr-only" htmlFor="market-search">Search the marketplace</label>
          <span className="search-icon" aria-hidden="true">⌕</span>
          <input id="market-search" type="search" maxLength={100} placeholder="Search for something lovely…" value={searchInput} onChange={(event) => setSearchInput(event.target.value)} />
          <button type="submit" aria-label="Submit product search">Search</button>
        </form>
        <button className="cart-button" type="button" onClick={() => void openCart()} aria-label={`Open basket${cartCount ? `, ${cartCount} items` : ''}`}>
          <span className="bag-icon" aria-hidden="true">♧</span><span className="cart-label">Basket</span>
          <span className="cart-count" aria-live="polite" aria-atomic="true">{cartCount}</span>
        </button>
      </header>

      <main>
        {error && (
          <div className="error-banner" role="alert">
            <span>{error}</span>
            {page !== 'confirmation' && <button type="button" className="text-button" onClick={retryCurrentPage}>Try again</button>}
            <button type="button" className="dismiss-button" aria-label="Dismiss error" onClick={() => setError(null)}>×</button>
          </div>
        )}
        <p className="sr-only" role="status" aria-live="polite">{notice}</p>

        {page === 'catalog' && (
          <>
            {!appliedQuery && (
              <section className="hero" aria-labelledby="hero-title">
                <div className="hero-copy">
                  <span className="hero-kicker"><span className="sparkle" aria-hidden="true">✳</span> YOUR EVERYDAY, A LITTLE LOVELIER</span>
                  <h1 id="hero-title">Good things<br />find their way <em>home.</em></h1>
                  <p>Small joys, useful things, and thoughtful details for the spaces and days you call yours.</p>
                  <button className="button button-dark" type="button" onClick={() => document.getElementById('discover')?.scrollIntoView({ behavior: 'smooth' })}>Explore the collection <span aria-hidden="true">↓</span></button>
                  <div className="hero-footnote"><span className="tiny-star" aria-hidden="true">✳</span> Curated for the everyday</div>
                </div>
                <div className="hero-art" aria-hidden="true">
                  <div className="hero-sticker">A little<br />something<br /><span>for you</span></div>
                  <div className="hero-orbit hero-orbit-one" />
                  <div className="hero-orbit hero-orbit-two" />
                  <div className="hero-feature-art"><ProductArtwork product={products[2] ?? { id: 'p-1003', name: 'Ceramic Breakfast Set' }} /></div>
                  <div className="hero-mini-art"><ProductArtwork product={products[1] ?? { id: 'p-1002', name: 'Canvas Weekend Tote' }} /></div>
                  <span className="hero-sparkle sparkle-one">✳</span><span className="hero-sparkle sparkle-two">✳</span>
                </div>
                <div className="hero-bottom-note"><span>01</span><span className="note-line" /><span>Thoughtful finds, made for real life</span></div>
              </section>
            )}

            <section id="discover" className="catalog-section" aria-labelledby="catalog-heading">
              <div className="section-heading">
                <div>
                  <span className="eyebrow section-eyebrow">THE GOOD FINDS EDIT</span>
                  <h2 id="catalog-heading">{appliedQuery ? `Results for “${appliedQuery}”` : 'A collection of little joys'}</h2>
                  <p>{appliedQuery ? 'A few lovely things we found for you.' : 'Made to be used, loved, and lived with.'}</p>
                </div>
                <span className="result-count">{loadingCatalog ? 'Finding your things…' : `${visibleProducts.length} lovely ${visibleProducts.length === 1 ? 'find' : 'finds'}`}</span>
              </div>

              {!loadingCatalog && products.length > 0 && (
                <div className="category-tabs" role="group" aria-label="Filter products by category">
                  {categories.map((category) => (
                    <button key={category} type="button" className={activeCategory === category ? 'category-tab active' : 'category-tab'} aria-pressed={activeCategory === category} onClick={() => setActiveCategory(category)}>{category}</button>
                  ))}
                </div>
              )}

              {loadingCatalog ? (
                <div className="loading-grid" aria-label="Loading products" aria-busy="true">
                  {Array.from({ length: 4 }, (_, index) => <div className="skeleton-card" key={index}><span /><i /><i /></div>)}
                </div>
              ) : visibleProducts.length > 0 ? (
                <div className="product-grid">
                  {visibleProducts.map((product) => <ProductCard key={product.id} product={product} onOpen={() => void openProduct(product.id)} onAdd={() => void addToCart(product)} busy={busy && busyProductId === product.id} />)}
                </div>
              ) : error ? (
                <div className="empty-state catalog-empty">
                  <div className="empty-illustration" aria-hidden="true">!</div>
                  <h3>We couldn’t load your finds</h3>
                  <p>Check your connection to the marketplace service, then try again.</p>
                  <button className="button button-outline" type="button" onClick={retryCurrentPage}>Try again</button>
                </div>
              ) : (
                <div className="empty-state catalog-empty">
                  <div className="empty-illustration" aria-hidden="true">⌕</div>
                  <h3>{products.length ? 'Nothing in this corner just yet' : 'No finds for that search'}</h3>
                  <p>{products.length ? 'Try another collection to see what catches your eye.' : 'Try a different word or take a look at everything.'}</p>
                  <button className="button button-outline" type="button" onClick={clearSearch}>See all finds</button>
                </div>
              )}
              <div className="catalog-bottom-note"><span className="tiny-star" aria-hidden="true">✳</span> Good things, chosen with care <span className="note-line" /> Make room for a little joy</div>
            </section>
          </>
        )}

        {page === 'detail' && (
          <section className="detail-section" aria-label="Product details">
            <button className="back-link" type="button" onClick={showCatalog}><span aria-hidden="true">←</span> Back to the finds</button>
            {!selectedProduct ? (
              <div className="detail-loading" aria-busy={!error}><div className="detail-placeholder" /> <p>{error ? 'Product details are unavailable.' : 'Finding the details…'}</p></div>
            ) : (
              <div className="product-detail">
                <div className="detail-art"><ProductArtwork product={selectedProduct} /></div>
                <div className="detail-copy">
                  <span className="eyebrow">{selectedProduct.category} · THE GOOD FINDS EDIT</span>
                  <h1>{selectedProduct.name}</h1>
                  <p className="detail-price">{formatMoney({ amount: selectedProduct.unitPrice, currency: selectedProduct.currency })}</p>
                  <div className="detail-rule" />
                  <p className="detail-description">{selectedProduct.description}</p>
                  <div className="detail-promise"><span className="promise-star" aria-hidden="true">✳</span><span>Thoughtfully picked for everyday use.<br /><small>A prototype product with mock details.</small></span></div>
                  <button className="button button-primary detail-add" type="button" disabled={busy} onClick={() => void addToCart(selectedProduct)}>{busy && busyProductId === selectedProduct.id ? 'Adding to basket…' : 'Add to basket'} <span aria-hidden="true">＋</span></button>
                  <p className="no-payment-note">Mock checkout only · no payment or personal details</p>
                </div>
              </div>
            )}
          </section>
        )}

        {page === 'cart' && (
          <section className="cart-page" aria-labelledby="cart-heading">
            <button className="back-link" type="button" onClick={showCatalog}><span aria-hidden="true">←</span> Keep browsing</button>
            <div className="cart-title-row"><div><span className="eyebrow section-eyebrow">YOUR LITTLE COLLECTION</span><h1 id="cart-heading">Your basket <span>({cartCount})</span></h1></div></div>
            {busy && !cart ? <div className="empty-state"><p>Opening your basket…</p></div> : !cart || cart.items.length === 0 ? (
              <div className="empty-state cart-empty">
                <div className="empty-illustration basket-empty-icon" aria-hidden="true">♧</div>
                <h2>Your basket is taking a little pause</h2>
                <p>When something feels just right, you can save it here.</p>
                <button className="button button-dark" type="button" onClick={showCatalog}>Find something lovely <span aria-hidden="true">→</span></button>
              </div>
            ) : (
              <div className="cart-layout">
                <div className="cart-items" aria-label="Items in your basket">
                  {cart.items.map((line) => <CartRow key={line.productId} line={line} busy={busy} onQuantity={(quantity) => void updateQuantity(line.productId, quantity)} onRemove={() => void removeItem(line.productId)} />)}
                </div>
                <OrderSummary cart={cart} busy={busy} onCheckout={() => void checkout()} />
              </div>
            )}
          </section>
        )}

        {page === 'confirmation' && confirmation && (
          <section className="confirmation-page" aria-labelledby="confirmation-heading">
            <div className="confirmation-icon" aria-hidden="true"><span>✓</span></div>
            <span className="eyebrow section-eyebrow">A MOCK MOMENT, MADE WITH CARE</span>
            <h1 id="confirmation-heading">That’s a lovely choice.</h1>
            <p className="confirmation-lede">Your pretend order is all wrapped up. No payment was taken — this is just a little preview.</p>
            <div className="confirmation-card">
              <div className="confirmation-card-top"><span>Mock order</span><span>#{confirmation.confirmationId.slice(0, 8).toUpperCase()}</span></div>
              <ul>{confirmation.items.map((line) => <li key={line.productId}><span>{line.name} <small>× {line.quantity}</small></span><strong>{formatMoney(line.lineTotal)}</strong></li>)}</ul>
              <div className="confirmation-total"><span>Mock total</span><strong>{formatMoney(confirmation.subtotal)}</strong></div>
              <p className="simulation-label"><span aria-hidden="true">✳</span> SIMULATED CHECKOUT · NO PAYMENT PROCESSED</p>
            </div>
            <button className="button button-dark" type="button" onClick={showCatalog}>Back to the good finds <span aria-hidden="true">→</span></button>
          </section>
        )}
      </main>

      <footer className="site-footer">
        <button className="footer-brand" type="button" onClick={showCatalog}>kora<span>market</span></button>
        <p>Everyday things, chosen with a little extra thought.</p>
        <span className="footer-disclaimer">A small marketplace prototype · Checkout is simulated</span>
      </footer>
    </div>
  );
}
