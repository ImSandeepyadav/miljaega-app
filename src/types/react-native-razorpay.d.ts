/** Minimal typings for react-native-razorpay@3 (ships no types). */
declare module 'react-native-razorpay' {
  export interface CheckoutOptions {
    key: string;
    order_id?: string;
    amount?: number | string;
    currency?: string;
    name?: string;
    description?: string;
    image?: string;
    prefill?: { email?: string; contact?: string; name?: string };
    theme?: { color?: string };
    [k: string]: unknown;
  }
  export interface CheckoutSuccess {
    razorpay_payment_id: string;
    razorpay_order_id?: string;
    razorpay_signature?: string;
  }
  export interface CheckoutError {
    code: number;
    description: string;
  }
  export default class RazorpayCheckout {
    static open(options: CheckoutOptions): Promise<CheckoutSuccess>;
  }
}
