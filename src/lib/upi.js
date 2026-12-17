export function round2(val) {
  return Math.round((Number(val || 0) + Number.EPSILON) * 100) / 100;
}

export function formatInr(amount) {
  const num = Number(amount || 0);
  return `₹${num.toLocaleString('en-IN', {
    minimumFractionDigits: num % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  })}`;
}

export function generateOrderId() {
  const datePart = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const rand = Math.random().toString(36).slice(2, 8).toUpperCase();
  return `ORD-${datePart}-${rand}`;
}

/**
 * Computes exact checkout totals including cart items, selected Order Bumps,
 * Promo Code discounts, and free-shipping thresholds.
 */
export function calculateCheckoutTotals({
  items = [],
  selectedBumps = [],
  promo = null,
  freeShippingThreshold = 999,
  standardShippingFee = 49,
}) {
  const itemsSubtotal = round2(
    items.reduce((sum, item) => sum + Number(item.price) * Number(item.quantity || 1), 0)
  );
  const bumpsSubtotal = round2(
    selectedBumps.reduce((sum, bump) => sum + Number(bump.price || 0), 0)
  );
  const subtotal = round2(itemsSubtotal + bumpsSubtotal);

  const isDigitalOnly =
    items.length > 0 &&
    items.every((item) => Boolean(item.isDigital) || item.slug === 'sampattupay-live-test-pass') &&
    selectedBumps.length === 0;

  let discount = 0;
  let freeShipByPromo = false;

  if (promo && subtotal >= Number(promo.minOrder || 0)) {
    if (promo.type === 'percent') {
      discount = round2((subtotal * Number(promo.value)) / 100);
    } else if (promo.type === 'flat') {
      discount = round2(Math.min(subtotal, Number(promo.value)));
    } else if (promo.type === 'freeship') {
      freeShipByPromo = true;
    }
  }

  const afterDiscount = Math.max(0, round2(subtotal - discount));
  const shipping =
    items.length === 0 || isDigitalOnly || freeShipByPromo || afterDiscount >= freeShippingThreshold
      ? 0
      : standardShippingFee;

  const total = items.length === 0 ? 0 : round2(Math.max(1, afterDiscount + shipping));

  return {
    itemsSubtotal,
    bumpsSubtotal,
    subtotal,
    discount,
    shipping,
    total,
    freeShippingRemaining: Math.max(0, round2(freeShippingThreshold - afterDiscount)),
  };
}

/**
 * Generates an NPCI-compliant UPI deep link (`upi://pay?...`) plus app-specific
 * mobile URI schemes for instant 1-tap launch on Android & iOS.
 */
export function buildMobileUpiLinks({
  upiId = 'merchant@upi',
  merchantName = 'SampattuPay Store',
  amount = 1,
  orderId = '',
  note = '',
}) {
  const cleanPa = String(upiId || 'merchant@upi').trim();
  const cleanPn = String(merchantName || 'SampattuPay Store').trim().slice(0, 50);
  const cleanAmt = round2(Math.max(1, Number(amount || 1))).toFixed(2);
  const cleanTr = String(orderId || '').replace(/[^A-Za-z0-9]/g, '').toUpperCase().slice(0, 35);
  const cleanTn = String(note || (orderId ? `Order ${orderId}` : 'SampattuPay Checkout'))
    .trim()
    .slice(0, 50);

  const params = new URLSearchParams({
    pa: cleanPa,
    pn: cleanPn,
    am: cleanAmt,
    cu: 'INR',
    tn: cleanTn,
  });
  if (cleanTr) params.set('tr', cleanTr);

  const query = params.toString();
  const genericUpi = `upi://pay?${query}`;

  return {
    genericUpi,
    apps: [
      { id: 'phonepe', name: 'PhonePe', badge: 'Instant', color: '#5f259f', href: `phonepe://pay?${query}` },
      { id: 'gpay', name: 'Google Pay', badge: 'Popular', color: '#1a73e8', href: `tez://upi/pay?${query}` },
      { id: 'paytm', name: 'Paytm', badge: 'Fast', color: '#00baf2', href: `paytmmp://pay?${query}` },
      { id: 'bhim', name: 'BHIM UPI', badge: 'NPCI', color: '#00796b', href: genericUpi },
      { id: 'cred', name: 'CRED UPI', badge: 'Rewards', color: '#111827', href: `credpay://upi/pay?${query}` },
      { id: 'any', name: 'Any UPI App', badge: 'Universal', color: '#4f46e5', href: genericUpi },
    ],
  };
}
