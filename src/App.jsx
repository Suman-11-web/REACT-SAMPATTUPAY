import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ShoppingBag,
  Search,
  Zap,
  Moon,
  Sun,
  Code2,
  Package,
  X,
  Plus,
  Minus,
  Check,
  Copy,
  Sparkles,
  ArrowRight,
  AlertTriangle,
} from 'lucide-react';
import { ORDER_BUMPS, PRODUCTS, PROMO_CODES } from './data/catalog';
import { calculateCheckoutTotals, formatInr, generateOrderId } from './lib/upi';
import { useSampattuPay } from './hooks/useSampattuPay';
import { useOrderStatusPolling } from './hooks/useOrderStatusPolling';
import { VerifiedTrustBadge } from './components/VerifiedTrustBadge';
import { OrderBumpCard } from './components/OrderBumpCard';
import { MobileUpiDeepLinks } from './components/MobileUpiDeepLinks';
import { LiveStatusPoller } from './components/LiveStatusPoller';
import { ReceiptModal } from './components/ReceiptModal';

const CART_KEY = 'sp_react_cart_v1';
const ORDERS_KEY = 'sp_react_orders_v1';

function loadJson(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

export default function App() {
  const storeName = import.meta.env.VITE_STORE_NAME || 'SampattuPay Studio';
  const { apiKey, sdkUrl, sdkStatus, sdkError, isPlaceholderKey, openCheckout } = useSampattuPay();

  const [theme, setTheme] = useState('light');
  const [view, setView] = useState('store'); // store | checkout | orders | dev | receipt
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('All');
  const [cartOpen, setCartOpen] = useState(false);

  const [cart, setCart] = useState(() => loadJson(CART_KEY, []));
  const [orders, setOrders] = useState(() => loadJson(ORDERS_KEY, []));
  const [quickItems, setQuickItems] = useState(null);

  const [selectedBumpIds, setSelectedBumpIds] = useState(['bump-express-shield']);
  const [promoInput, setPromoInput] = useState('');
  const [appliedPromo, setAppliedPromo] = useState(null);
  const [promoMessage, setPromoMessage] = useState('');

  const [customer, setCustomer] = useState({
    name: 'Aarav Sharma',
    email: 'aarav@example.com',
    phone: '9876543210',
    address: 'Indiranagar, Bengaluru, Karnataka 560038',
  });

  const [activeOrderId, setActiveOrderId] = useState(() => generateOrderId());
  const [pollingActive, setPollingActive] = useState(false);
  const [checkoutNotice, setCheckoutNotice] = useState('');
  const [activeReceipt, setActiveReceipt] = useState(null);
  const [copiedSnippet, setCopiedSnippet] = useState(false);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);

  useEffect(() => {
    localStorage.setItem(CART_KEY, JSON.stringify(cart));
  }, [cart]);

  useEffect(() => {
    localStorage.setItem(ORDERS_KEY, JSON.stringify(orders));
  }, [orders]);

  const categories = useMemo(
    () => ['All', ...Array.from(new Set(PRODUCTS.map((p) => p.category)))],
    []
  );

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return PRODUCTS.filter((p) => {
      const catOk = category === 'All' || p.category === category;
      const qOk =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q);
      return catOk && qOk;
    });
  }, [search, category]);

  const checkoutItems = quickItems && quickItems.length > 0 ? quickItems : cart;

  const selectedBumps = useMemo(
    () => ORDER_BUMPS.filter((b) => selectedBumpIds.includes(b.id)),
    [selectedBumpIds]
  );

  const totals = useMemo(
    () =>
      calculateCheckoutTotals({
        items: checkoutItems,
        selectedBumps: checkoutItems.length > 0 ? selectedBumps : [],
        promo: appliedPromo,
      }),
    [checkoutItems, selectedBumps, appliedPromo]
  );

  const cartCount = useMemo(
    () => cart.reduce((sum, i) => sum + Number(i.quantity || 0), 0),
    [cart]
  );

  const addToCart = (product) => {
    setCart((prev) => {
      const exists = prev.find((i) => i.id === product.id);
      if (exists) {
        return prev.map((i) =>
          i.id === product.id ? { ...i, quantity: Math.min(20, i.quantity + 1) } : i
        );
      }
      return [...prev, { ...product, quantity: 1 }];
    });
    setCartOpen(true);
  };

  const updateCartQty = (id, delta) => {
    setCart((prev) =>
      prev
        .map((i) => (i.id === id ? { ...i, quantity: i.quantity + delta } : i))
        .filter((i) => i.quantity > 0)
    );
  };

  const startQuickBuy = (product) => {
    setQuickItems([{ ...product, quantity: 1 }]);
    setActiveOrderId(generateOrderId());
    setCheckoutNotice('');
    setPollingActive(false);
    setView('checkout');
  };

  const goToCartCheckout = () => {
    setQuickItems(null);
    setCartOpen(false);
    setActiveOrderId(generateOrderId());
    setCheckoutNotice('');
    setPollingActive(false);
    setView('checkout');
  };

  const handleApplyPromo = (codeRaw) => {
    const code = String(codeRaw ?? promoInput).trim().toUpperCase();
    const found = PROMO_CODES.find((p) => p.code === code);
    if (!found) {
      setAppliedPromo(null);
      setPromoMessage(`Promo "${code}" is not valid. Try PAYLOOM10, WELCOME200, or FREESHIP.`);
      return;
    }
    if (totals.subtotal < found.minOrder) {
      setAppliedPromo(null);
      setPromoMessage(`Minimum order of ${formatInr(found.minOrder)} required for ${found.code}.`);
      return;
    }
    setPromoInput(found.code);
    setAppliedPromo(found);
    setPromoMessage(`Applied ${found.code}: ${found.label}`);
  };

  const finalizeOrder = useCallback(
    (payload = {}) => {
      const confirmedOrder = {
        orderId: payload.order_id || activeOrderId,
        referenceCode: payload.reference_code || payload.payloom_reference || `PLM-${Date.now().toString().slice(-6)}`,
        utr: payload.utr || payload.bank_utr || '',
        payerName: payload.payer_name || customer.name,
        upiApp: payload.upi_app || payload.source_app || 'UPI',
        receiptUrl: payload.receipt_url || '',
        paymentStatus: 'PAID',
        customerName: customer.name,
        customerEmail: customer.email,
        customerPhone: customer.phone,
        items: checkoutItems,
        bumps: selectedBumps,
        promoCode: appliedPromo?.code || '',
        totals,
        createdAt: new Date().toLocaleString('en-IN'),
      };

      setPollingActive(false);
      setOrders((prev) => [confirmedOrder, ...prev.filter((o) => o.orderId !== confirmedOrder.orderId)]);
      setActiveReceipt(confirmedOrder);
      if (!quickItems) {
        setCart([]);
        setAppliedPromo(null);
      }
      setQuickItems(null);
      setView('receipt');
    },
    [activeOrderId, customer, checkoutItems, selectedBumps, appliedPromo, totals, quickItems]
  );

  const { pollState, resetPolling } = useOrderStatusPolling({
    orderId: activeOrderId,
    active: pollingActive,
    onConfirmed: finalizeOrder,
  });

  const handleLaunchSampattuPay = (e) => {
    e.preventDefault();
    if (checkoutItems.length === 0) return;

    setCheckoutNotice('Opening SampattuPay UPI modal...');
    setPollingActive(true);

    try {
      openCheckout({
        amount: totals.total,
        title: `${storeName} · ${activeOrderId}`,
        orderId: activeOrderId,
        customerName: customer.name,
        onPaid: (data) => {
          setCheckoutNotice('Payment verified! Preparing your receipt...');
          finalizeOrder(data);
        },
        onStay: () => {
          setPollingActive(false);
          resetPolling();
          setCheckoutNotice('Checkout closed. Click Pay with SampattuPay UPI whenever you are ready.');
        },
        onCancel: () => {
          setPollingActive(false);
          resetPolling();
          setCheckoutNotice('Payment was cancelled. You can retry anytime or switch UPI apps below.');
        },
      });
    } catch (err) {
      setPollingActive(false);
      setCheckoutNotice(err?.message || 'Could not launch payment.js modal.');
    }
  };

  const handleSimulateSandboxPaid = () => {
    const fakeUtr = `4352${Math.floor(10000000 + Math.random() * 89999999)}`;
    finalizeOrder({
      order_id: activeOrderId,
      reference_code: `PLM-DEMO-${activeOrderId.slice(-6)}`,
      utr: fakeUtr,
      payer_name: customer.name,
      upi_app: 'PhonePe (Sandbox Demo)',
    });
  };

  const sdkSnippet = `PaymentGateway.pay({
  apiKey: "${apiKey}",
  amount: ${totals.total || 1},
  title: "${storeName} · ${activeOrderId}",
  orderId: "${activeOrderId}",
  customerName: "${customer.name}",
  onPaid: (data) => console.log("Verified UTR:", data.utr),
  onCancel: () => console.log("Cancelled"),
});`;

  const copySnippet = async () => {
    try {
      await navigator.clipboard.writeText(sdkSnippet);
      setCopiedSnippet(true);
      setTimeout(() => setCopiedSnippet(false), 1600);
    } catch {}
  };

  return (
    <div className="app-shell">
      <header className="navbar no-print">
        <div className="container nav-inner">
          <button type="button" className="brand-btn" onClick={() => setView('store')}>
            <span className="brand-logo"><Zap size={16} /></span>
            <span>{storeName}</span>
            <span className="stack-chip">React 18 · Vite</span>
          </button>

          <nav className="nav-tabs">
            <button type="button" className={view === 'store' ? 'active' : ''} onClick={() => setView('store')}>
              Store
            </button>
            <button type="button" className={view === 'checkout' ? 'active' : ''} onClick={() => setView('checkout')}>
              Checkout
            </button>
            <button type="button" className={view === 'orders' ? 'active' : ''} onClick={() => setView('orders')}>
              <Package size={15} /> Orders ({orders.length})
            </button>
            <button type="button" className={view === 'dev' ? 'active' : ''} onClick={() => setView('dev')}>
              <Code2 size={15} /> SDK Inspector
            </button>
          </nav>

          <div className="nav-right">
            <button
              type="button"
              className="icon-btn"
              onClick={() => setTheme((t) => (t === 'light' ? 'dark' : 'light'))}
              title="Toggle theme"
            >
              {theme === 'light' ? <Moon size={16} /> : <Sun size={16} />}
            </button>
            <button type="button" className="cart-pill-btn" onClick={() => setCartOpen(true)}>
              <ShoppingBag size={15} />
              <span>Cart</span>
              <span className="cart-count">{cartCount}</span>
            </button>
          </div>
        </div>
      </header>

      <main className="container main-wrap">
        {view === 'store' && (
          <>
            <section className="hero-banner">
              <div className="hero-left">
                <span className="eyebrow-pill">
                  <Sparkles size={13} /> Embedded payment.js · Live Polling · Mobile UPI
                </span>
                <h1>Zero-MDR UPI Checkout Built for Modern React Apps</h1>
                <p>
                  Drop in SampattuPay&apos;s modal checkout with high-converting Order Bumps,
                  real-time status polling, a Verified Trust Badge, and 1-tap Mobile UPI Deep Links.
                </p>
                <div className="hero-cta-row">
                  <button
                    type="button"
                    className="btn btn-primary"
                    onClick={() => startQuickBuy(PRODUCTS[0])}
                  >
                    Try ₹1 Live UPI Test <ArrowRight size={15} />
                  </button>
                  <button type="button" className="btn btn-ghost" onClick={() => setView('dev')}>
                    Inspect payment.js Payload
                  </button>
                </div>
              </div>
              <div className="hero-right">
                <VerifiedTrustBadge compact />
              </div>
            </section>

            <section className="filter-bar">
              <div className="cat-row">
                {categories.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    className={`cat-chip ${category === cat ? 'active' : ''}`}
                    onClick={() => setCategory(cat)}
                  >
                    {cat}
                  </button>
                ))}
              </div>
              <div className="search-box">
                <Search size={15} className="muted" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search products..."
                />
              </div>
            </section>

            <section className="product-grid">
              {filteredProducts.map((p) => {
                const disc = p.mrp > p.price ? Math.round(((p.mrp - p.price) / p.mrp) * 100) : 0;
                return (
                  <article key={p.id} className="card product-card">
                    <div className="product-art" style={{ background: p.accent }}>
                      <span className="art-badge">{p.badge}</span>
                      <span className="art-icon">{p.icon}</span>
                    </div>
                    <div className="product-content">
                      <div className="muted small">
                        {p.category} · ★ {p.rating.toFixed(1)} ({p.reviews})
                      </div>
                      <h3>{p.name}</h3>
                      <p className="muted small">{p.description}</p>
                      <div className="price-line">
                        <strong>{formatInr(p.price)}</strong>
                        {p.mrp > p.price && <span className="mrp">{formatInr(p.mrp)}</span>}
                        {disc > 0 && <span className="off-pill">{disc}% off</span>}
                      </div>
                      <div className="card-btn-row">
                        <button type="button" className="btn btn-outline btn-sm" onClick={() => addToCart(p)}>
                          Add to Cart
                        </button>
                        <button type="button" className="btn btn-primary btn-sm" onClick={() => startQuickBuy(p)}>
                          Buy UPI ⚡
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </section>
          </>
        )}

        {view === 'checkout' && (
          <section className="checkout-page">
            <div className="section-head">
              <div>
                <span className="eyebrow-pill">Embedded SampattuPay Checkout</span>
                <h1>Complete Your UPI Order</h1>
              </div>
              <span className={`status-pill ${sdkStatus === 'ready' ? 'success' : 'muted'}`}>
                payment.js: {sdkStatus.toUpperCase()}
              </span>
            </div>

            {isPlaceholderKey && (
              <div className="notice-banner warn">
                <AlertTriangle size={16} />
                <span>
                  Demo key active (<code>VITE_SAMPATTUPAY_API_KEY</code>). Paste your real key in{' '}
                  <code>.env</code> for live QR payments, or use <strong>Simulate Sandbox Payment</strong> below.
                </span>
              </div>
            )}

            <div className="checkout-grid">
              <form className="card checkout-form" onSubmit={handleLaunchSampattuPay}>
                <h3>1. Customer Details</h3>
                <label>
                  Full Name
                  <input
                    type="text"
                    required
                    value={customer.name}
                    onChange={(e) => setCustomer({ ...customer, name: e.target.value })}
                  />
                </label>
                <div className="grid-2">
                  <label>
                    Email
                    <input
                      type="email"
                      required
                      value={customer.email}
                      onChange={(e) => setCustomer({ ...customer, email: e.target.value })}
                    />
                  </label>
                  <label>
                    Phone
                    <input
                      type="tel"
                      required
                      value={customer.phone}
                      onChange={(e) => setCustomer({ ...customer, phone: e.target.value })}
                    />
                  </label>
                </div>
                <label>
                  Delivery Address
                  <textarea
                    rows={2}
                    required
                    value={customer.address}
                    onChange={(e) => setCustomer({ ...customer, address: e.target.value })}
                  />
                </label>

                <OrderBumpCard
                  bumps={ORDER_BUMPS}
                  selectedIds={selectedBumpIds}
                  onToggle={(id) =>
                    setSelectedBumpIds((prev) =>
                      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
                    )
                  }
                />

                <div className="checkout-cta-stack">
                  <button
                    type="submit"
                    className="btn btn-primary btn-lg btn-block"
                    disabled={checkoutItems.length === 0}
                  >
                    <Zap size={17} /> Pay {formatInr(totals.total)} with SampattuPay Modal
                  </button>
                  <button
                    type="button"
                    className="btn btn-outline btn-block"
                    disabled={checkoutItems.length === 0}
                    onClick={handleSimulateSandboxPaid}
                  >
                    Simulate Sandbox Paid Receipt (Test UX Without Live Key)
                  </button>
                </div>

                {checkoutNotice && <div className="checkout-notice">{checkoutNotice}</div>}

                <VerifiedTrustBadge />
              </form>

              <div className="checkout-side">
                <div className="card">
                  <h3>Order Summary</h3>
                  {checkoutItems.length === 0 ? (
                    <p className="muted small">
                      No items in checkout.{' '}
                      <button type="button" className="link-btn" onClick={() => setView('store')}>
                        Browse products →
                      </button>
                    </p>
                  ) : (
                    <>
                      <div className="summary-items">
                        {checkoutItems.map((item) => (
                          <div key={item.id} className="summary-row">
                            <span>
                              {item.name} × {item.quantity}
                            </span>
                            <strong>{formatInr(item.price * item.quantity)}</strong>
                          </div>
                        ))}
                        {selectedBumps.map((b) => (
                          <div key={b.id} className="summary-row bump-line">
                            <span>+ {b.title}</span>
                            <strong>{formatInr(b.price)}</strong>
                          </div>
                        ))}
                      </div>

                      <div className="promo-row">
                        <input
                          type="text"
                          value={promoInput}
                          onChange={(e) => setPromoInput(e.target.value)}
                          placeholder="Promo code (PAYLOOM10)"
                        />
                        <button
                          type="button"
                          className="btn btn-outline btn-sm"
                          onClick={() => handleApplyPromo()}
                        >
                          Apply
                        </button>
                      </div>
                      <div className="promo-chips">
                        {PROMO_CODES.map((p) => (
                          <button
                            key={p.code}
                            type="button"
                            className="promo-chip"
                            onClick={() => handleApplyPromo(p.code)}
                          >
                            {p.code}
                          </button>
                        ))}
                      </div>
                      {promoMessage && <div className="muted small" style={{ marginBottom: 10 }}>{promoMessage}</div>}

                      <div className="summary-totals">
                        <div className="summary-row">
                          <span>Subtotal</span>
                          <span>{formatInr(totals.subtotal)}</span>
                        </div>
                        {totals.discount > 0 && (
                          <div className="summary-row text-success">
                            <span>Discount ({appliedPromo?.code})</span>
                            <span>−{formatInr(totals.discount)}</span>
                          </div>
                        )}
                        <div className="summary-row">
                          <span>Shipping</span>
                          <span>{totals.shipping === 0 ? 'FREE' : formatInr(totals.shipping)}</span>
                        </div>
                        <div className="summary-row grand">
                          <span>Payable Total</span>
                          <strong>{formatInr(totals.total)}</strong>
                        </div>
                      </div>
                    </>
                  )}
                </div>

                <LiveStatusPoller orderId={activeOrderId} active={pollingActive} pollState={pollState} />

                {checkoutItems.length > 0 && (
                  <MobileUpiDeepLinks amount={totals.total} orderId={activeOrderId} />
                )}
              </div>
            </div>
          </section>
        )}

        {view === 'receipt' && (
          <ReceiptModal order={activeReceipt} onClose={() => setView('store')} />
        )}

        {view === 'orders' && (
          <section>
            <h1>Your Orders ({orders.length})</h1>
            {orders.length === 0 ? (
              <div className="card empty-card">
                <p className="muted">No orders yet. Try the ₹1 Live UPI Test Pass or Sandbox Demo!</p>
                <button type="button" className="btn btn-primary" onClick={() => startQuickBuy(PRODUCTS[0])}>
                  Try ₹1 Live UPI Test ⚡
                </button>
              </div>
            ) : (
              <div className="orders-list">
                {orders.map((ord) => (
                  <div key={ord.orderId} className="card order-row-card">
                    <div>
                      <strong>{ord.orderId}</strong> · {formatInr(ord.totals.total)}
                      <div className="muted small">
                        Ref: <code>{ord.referenceCode}</code> · UTR: <code>{ord.utr || '—'}</code> · {ord.createdAt}
                      </div>
                    </div>
                    <div className="order-row-actions">
                      <span className="status-pill success">{ord.paymentStatus}</span>
                      <button
                        type="button"
                        className="btn btn-outline btn-sm"
                        onClick={() => {
                          setActiveReceipt(ord);
                          setView('receipt');
                        }}
                      >
                        View Receipt
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}

        {view === 'dev' && (
          <section className="dev-section">
            <h1>SampattuPay React SDK Inspector</h1>
            <div className="grid-2">
              <div className="card">
                <h3>Runtime SDK Status</h3>
                <div className="summary-row"><span>SDK Script URL</span><code>{sdkUrl}</code></div>
                <div className="summary-row"><span>SDK Status</span><span className="status-pill success">{sdkStatus}</span></div>
                <div className="summary-row"><span>API Key Mode</span><code>{apiKey.startsWith('pk_live_') ? 'LIVE' : 'TEST / PLACEHOLDER'}</code></div>
                {sdkError && <p className="muted small">{sdkError}</p>}
              </div>

              <div className="card">
                <div className="section-head" style={{ marginBottom: 10 }}>
                  <h3 style={{ margin: 0 }}>Live PaymentGateway.pay() Payload</h3>
                  <button type="button" className="btn btn-outline btn-xs" onClick={copySnippet}>
                    {copiedSnippet ? <Check size={13} /> : <Copy size={13} />}
                    {copiedSnippet ? 'Copied' : 'Copy'}
                  </button>
                </div>
                <pre className="code-block">{sdkSnippet}</pre>
              </div>
            </div>
          </section>
        )}
      </main>

      {/* Slide-over Cart Drawer */}
      {cartOpen && <div className="backdrop" onClick={() => setCartOpen(false)} />}
      <aside className={`drawer ${cartOpen ? 'open' : ''}`}>
        <div className="drawer-head">
          <h3>Your Cart ({cartCount})</h3>
          <button type="button" className="icon-btn" onClick={() => setCartOpen(false)}>
            <X size={18} />
          </button>
        </div>
        <div className="drawer-body">
          {cart.length === 0 ? (
            <p className="muted">Your cart is empty.</p>
          ) : (
            cart.map((item) => (
              <div key={item.id} className="cart-item-row">
                <div>
                  <strong>{item.name}</strong>
                  <div className="muted small">{formatInr(item.price)} each</div>
                </div>
                <div className="qty-box">
                  <button type="button" onClick={() => updateCartQty(item.id, -1)}>
                    <Minus size={13} />
                  </button>
                  <span>{item.quantity}</span>
                  <button type="button" onClick={() => updateCartQty(item.id, 1)}>
                    <Plus size={13} />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
        <div className="drawer-foot">
          <div className="summary-row grand">
            <span>Subtotal</span>
            <strong>{formatInr(cart.reduce((s, i) => s + i.price * i.quantity, 0))}</strong>
          </div>
          <button
            type="button"
            className="btn btn-primary btn-block"
            disabled={cart.length === 0}
            onClick={goToCartCheckout}
          >
            Checkout with UPI <ArrowRight size={15} />
          </button>
        </div>
      </aside>
    </div>
  );
}
