import test from 'node:test';
import assert from 'node:assert/strict';
import { buildMobileUpiLinks, calculateCheckoutTotals } from '../src/lib/upi.js';

test('calculateCheckoutTotals applies order bumps, promo codes, and free shipping cleanly', () => {
  const res = calculateCheckoutTotals({
    items: [{ slug: 'nova-65w-gan-charger', price: 1499, quantity: 1 }],
    selectedBumps: [{ id: 'bump-1', price: 99 }],
    promo: { code: 'PAYLOOM10', type: 'percent', value: 10, minOrder: 500 },
  });
  assert.equal(res.itemsSubtotal, 1499);
  assert.equal(res.bumpsSubtotal, 99);
  assert.equal(res.subtotal, 1598);
  assert.equal(res.discount, 159.8);
  assert.equal(res.shipping, 0);
  assert.equal(res.total, 1438.2);
});

test('calculateCheckoutTotals gives zero shipping on ₹1 Live UPI Test Pass without bumps', () => {
  const res = calculateCheckoutTotals({
    items: [{ slug: 'sampattupay-live-test-pass', price: 1, quantity: 1, isDigital: true }],
    selectedBumps: [],
  });
  assert.equal(res.shipping, 0);
  assert.equal(res.total, 1);
});

test('buildMobileUpiLinks generates valid NPCI upi://pay and app-specific deep links', () => {
  const { genericUpi, apps } = buildMobileUpiLinks({
    upiId: 'store@okaxis',
    merchantName: 'SampattuPay Studio',
    amount: 249.5,
    orderId: 'ORD-2026-AB12',
  });

  assert.ok(genericUpi.startsWith('upi://pay?'));
  assert.ok(genericUpi.includes('pa=store%40okaxis'));
  assert.ok(genericUpi.includes('am=249.50'));
  assert.ok(genericUpi.includes('cu=INR'));
  assert.ok(genericUpi.includes('tr=ORD2026AB12'));
  assert.equal(apps.length, 6);
  assert.ok(apps.find((a) => a.id === 'phonepe').href.startsWith('phonepe://pay?'));
  assert.ok(apps.find((a) => a.id === 'gpay').href.startsWith('tez://upi/pay?'));
  assert.ok(apps.find((a) => a.id === 'paytm').href.startsWith('paytmmp://pay?'));
});
