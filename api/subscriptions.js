import api from '@/lib/api';

// Contract: keplix-backend/docs/SUBSCRIPTIONS_API.md. Amounts from /plans and
// /payments are rupees; /order returns `amount` in paise (Razorpay's unit).
export const subscriptionsAPI = {
  getPlans: () => api.get('/subscriptions/plans'),
  getMine: () => api.get('/subscriptions/me'),
  createOrder: (plan_code, period) => api.post('/subscriptions/order', { plan_code, period }),
  verify: (payload) => api.post('/subscriptions/verify', payload),
  getPayments: () => api.get('/subscriptions/payments'),
  // Owner decision 2026-12-05: direct UPI to the business account, no gateway.
  createUpiOrder: (plan_code = 'gold', period = 'monthly') =>
    api.post('/subscriptions/upi/order', { plan_code, period }),
  submitUpiUtr: (order_ref, utr) => api.post('/subscriptions/upi/submit', { order_ref, utr }),
  requestRefund: (id, reason) => api.post(`/subscriptions/payments/${id}/refund-request`, { reason }),
};

export default subscriptionsAPI;
