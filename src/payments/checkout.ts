/**
 * Razorpay checkout wrapper. The api layer returns {orderId, razorpayOrderId,
 * amount, keyId} from selectReplyAndCreatePayment; we hand that to the UPI sheet.
 *
 * Mock mode simulates a successful capture without loading the native SDK, so
 * the whole pay→track flow runs with USE_MOCKS=true. Live mode opens the real
 * Razorpay UPI sheet. Server-side webhook is the source of truth for escrow;
 * this only drives the client sheet.
 */
import { USE_MOCKS } from '../config';
import { palette } from '../theme';

export interface CheckoutParams {
  keyId: string;
  razorpayOrderId: string;
  amount: number; // paise
  description: string;
  prefill?: { name?: string; contact?: string; email?: string };
}

export interface CheckoutResult {
  paymentId: string;
  orderId?: string;
  signature?: string;
}

export async function openCheckout(params: CheckoutParams): Promise<CheckoutResult> {
  if (USE_MOCKS) {
    await new Promise<void>(r => setTimeout(() => r(), 900));
    return { paymentId: `pay_mock_${Date.now()}`, orderId: params.razorpayOrderId, signature: 'mock_sig' };
  }
  // Lazy require so mock builds never touch the native module.
  const RazorpayCheckout = require('react-native-razorpay').default as typeof import('react-native-razorpay').default;
  const res = await RazorpayCheckout.open({
    key: params.keyId,
    order_id: params.razorpayOrderId,
    amount: params.amount,
    currency: 'INR',
    name: 'MilJaega',
    description: params.description,
    prefill: params.prefill,
    theme: { color: palette.teal500 },
  });
  return {
    paymentId: res.razorpay_payment_id,
    orderId: res.razorpay_order_id,
    signature: res.razorpay_signature,
  };
}
