/**
 * Client-side mirror of the backend Firestore shapes
 * (miljaega/functions/src/types.ts + docs/API-CONTRACT.md §1).
 *
 * Difference from the server types: Firestore `Timestamp` is normalized to epoch
 * milliseconds (`number`) at the api/ boundary, and every doc read through the
 * api layer carries its `id`. Money is always integer paise.
 */
export type Millis = number;

export type Geo = { lat: number; lng: number };
export type Vehicle = { make: string; model: string; year?: number };

export type QualityPref = 'genuine' | 'oem' | 'aftermarket' | 'any';
export type QualityLabel = 'genuine' | 'oem' | 'aftermarket' | 'local';
export type ReplyType = 'available' | 'can_arrange' | 'no';
export type OrderType = 'in_stock' | 'arrange';
export type EscrowState = 'held' | 'released' | 'refunded';
export type KycStatus = 'pending' | 'verified' | 'rejected';
export type Badge = 'verified' | 'top_rated' | 'genuine_parts';
export type RequestStatus = 'open' | 'fulfilled' | 'expired' | 'cancelled';

export type OrderStatus =
  | 'AWAITING_PAYMENT'
  | 'PAID_HELD'
  | 'SOURCING'
  | 'ARRIVED'
  | 'READY'
  | 'COLLECTED'
  | 'COMPLETED'
  | 'PAYMENT_FAILED'
  | 'CANCELLED'
  | 'DISPUTED'
  | 'REFUNDED';

export type DisputeStatus =
  | 'open'
  | 'resolved_refund'
  | 'resolved_release'
  | 'rejected';

export interface UserDoc {
  id: string;
  uid: string;
  phone?: string;
  name: string;
  defaultArea?: string;
  defaultGeo?: Geo;
  fcmTokens: string[];
  createdAt: Millis;
  updatedAt: Millis;
}

export interface VehicleDoc {
  id: string;
  make: string;
  model: string;
  year?: number;
  label?: string;
  createdAt: Millis;
}

export interface ShopDoc {
  id: string;
  ownerUid: string;
  name: string;
  phone: string;
  categories: string[];
  area: string;
  geo: Geo;
  rating: number;
  ratingCount: number;
  ordersFulfilled: number;
  avgReplyTimeMins: number;
  repliesCount?: number; // backend support field
  online: boolean;
  badges: Badge[];
  kycStatus: KycStatus;
  razorpayLinkedAccountId?: string;
  bankLast4?: string;
  createdAt: Millis;
  updatedAt: Millis;
}

export interface RequestDoc {
  id: string;
  customerUid: string;
  item: string;
  categoryId: string;
  vehicle: Vehicle;
  partNo?: string;
  photoUrl?: string;
  qualityPref: QualityPref;
  note?: string;
  /** 'single' = one item (existing flow); 'list' = many items in one request. */
  mode: 'single' | 'list';
  /** Populated only when mode === 'list'. */
  items?: { name: string; qty: number; note?: string }[];
  /** Pharmacy only — customer's uploaded prescription. */
  prescriptionUrl?: string;
  area: string;
  geo: Geo;
  status: RequestStatus;
  replyCount: number;
  shopsNotified: number;
  notifiedShopIds: string[]; // backend support field
  notifiedOwnerUids: string[]; // backend support field
  priceBand?: { min: number; max: number };
  createdAt: Millis;
  expiresAt: Millis;
}

export interface ReplyDoc {
  id: string;
  shopId: string;
  shopName: string;
  shopRating: number;
  shopDistanceKm: number;
  type: ReplyType;
  price?: number;
  qualityLabel?: QualityLabel;
  readyBy?: string; // 'today' | '2_days' | '3_4_days' | custom ISO date
  note?: string;
  /** List-request quote — per-item availability & price (A5b / B3b). */
  lineItems?: { itemName: string; available: boolean; price?: number }[];
  /** How many of the requested items this shop can fill (list quotes). */
  fillsCount?: number;
  fillsTotal?: number;
  createdAt: Millis;
}

export interface OrderTimelineEntry {
  state: OrderStatus;
  at: Millis;
  note?: string;
}

export interface OrderDoc {
  id: string;
  requestId: string;
  replyId: string;
  customerUid: string;
  shopId: string;
  shopName: string;
  item: string;
  qualityLabel?: QualityLabel;
  vehicle: Vehicle;
  type: OrderType;
  amount: number;
  commissionPct: number;
  commissionAmount: number;
  shopPayout: number;
  status: OrderStatus;
  escrowState: EscrowState;
  pickupCode: string;
  razorpayOrderId: string;
  razorpayPaymentId?: string;
  razorpayTransferId?: string;
  readyBy?: string;
  timeline: OrderTimelineEntry[];
  createdAt: Millis;
  updatedAt: Millis;
}

export interface ReviewDoc {
  id: string;
  orderId: string;
  shopId: string;
  customerUid: string;
  rating: number;
  tags: string[];
  text?: string;
  createdAt: Millis;
}

export interface DisputeDoc {
  id: string;
  orderId: string;
  customerUid: string;
  shopId: string;
  reason: string;
  description?: string;
  /** A21 — high-level category (Wrong item / Damaged / …). */
  reasonCategory?: string;
  /** A21 — evidence photos the customer attached. */
  photos?: string[];
  /** A21 — what the customer wants back. */
  desiredOutcome?: 'refund' | 'replacement';
  status: DisputeStatus;
  previousStatus?: OrderStatus; // backend support field
  createdAt: Millis;
  resolvedAt?: Millis;
}

export interface NotificationDoc {
  id: string;
  type: string;
  title: string;
  body: string;
  data: { orderId?: string; requestId?: string };
  read: boolean;
  createdAt: Millis;
}

export interface CategoryDoc {
  id: string;
  name: string;
  active: boolean;
  liveAreas: string[];
}

export interface PriceBandDoc {
  id: string;
  item: string;
  categoryId: string;
  min: number;
  max: number;
  updatedAt: Millis;
}

// ── Callable request/response shapes (contract §4) ─────────────────────────

export interface CreateProfileInput {
  name: string;
  defaultArea?: string;
  defaultGeo?: Geo;
}
export interface CreateRequestInput {
  item: string;
  categoryId: string;
  vehicle: Vehicle;
  partNo?: string;
  photoUrl?: string;
  qualityPref: QualityPref;
  note?: string;
  /** Pharmacy only — attached prescription. */
  prescriptionUrl?: string;
  area: string;
  geo: Geo;
}
export interface CreateRequestResult {
  requestId: string;
  shopsNotified: number;
}
export interface IdentifyPartResult {
  suggestedItem: string;
  suggestedCategory: string;
  confidence: number;
}
export interface PriceBand {
  min: number | null;
  max: number | null;
}
export interface SubmitReplyInput {
  requestId: string;
  type: ReplyType;
  price?: number;
  qualityLabel?: QualityLabel;
  readyBy?: string;
  note?: string;
}
export interface CreatePaymentResult {
  orderId: string;
  razorpayOrderId: string;
  amount: number;
  keyId: string;
}
export interface OnboardShopInput {
  name: string;
  categories: string[];
  area: string;
  geo: Geo;
  phone: string;
}
export interface StartKycInput {
  shopId: string;
  pan: string;
  bank: { acc: string; ifsc: string };
  docUrls: string[];
}
export interface StartKycResult {
  ok: boolean;
  kycStatus: KycStatus;
  linkedAccountId?: string;
}
export interface ShopProfileResult {
  id: string;
  name: string;
  area: string;
  rating: number;
  ratingCount: number;
  ordersFulfilled: number;
  avgReplyTimeMins: number;
  badges: Badge[];
  recentReviews: ReviewDoc[];
}

export type ShopOrderStatusUpdate = 'SOURCING' | 'ARRIVED' | 'READY';

// ── Feature-expansion docs (frontend + mock only) ──────────────────────────
// A18 / B13 — customer ↔ shop chat about an offer.
export interface ChatMessage {
  id: string;
  from: 'customer' | 'shop';
  text?: string;
  imageUrl?: string;
  at: Millis;
}
export interface ChatThread {
  id: string;
  replyId?: string;
  orderId?: string;
  shopId: string;
  shopName: string;
  customerUid: string;
  /** Pinned offer summary shown at the top of the thread. */
  offer?: { item: string; price?: number; readyBy?: string; qualityLabel?: QualityLabel };
  messages: ChatMessage[];
}

// A19 — saved / favourited shops.
export interface SavedShops {
  uid: string;
  shopIds: string[];
}

// A22 — MilJaega credits wallet.
export interface WalletTransaction {
  id: string;
  type: 'earn' | 'spend' | 'refund';
  amount: number;
  note: string;
  at: Millis;
}
export interface WalletDoc {
  uid: string;
  balance: number;
  transactions: WalletTransaction[];
}

// A23 — refer & earn.
export interface ReferralInvite {
  name: string;
  status: 'joined' | 'first_order' | 'rewarded';
}
export interface ReferralDoc {
  uid: string;
  code: string;
  reward: number;
  invited: ReferralInvite[];
}

// A24 / A24b — recurring orders.
export interface SubscriptionDoc {
  id: string;
  uid: string;
  shopId: string;
  shopName: string;
  item: string;
  qty: number;
  frequency: 'weekly' | 'monthly' | 'custom';
  nextDate: string; // ISO date
  status: 'active' | 'paused';
}

// B10 / B11 — shop's pre-priced catalog.
export interface CatalogItem {
  id: string;
  shopId: string;
  name: string;
  price: number;
  qualityLabel: QualityLabel;
  readyBy: string;
  autoReply: boolean;
}

// B14 — paid ranking boost.
export interface BoostDoc {
  shopId: string;
  plan: string;
  perDay: number;
  active: boolean;
  until?: Millis;
}

// B12 — shop performance insights.
export interface ShopInsights {
  winRatePct: number;
  avgReplyMins: number;
  received: number;
  replied: number;
  missed: number;
  topItems: { name: string; count: number }[];
}

// ── Feature-expansion callable inputs ──────────────────────────────────────
export interface CreateListRequestInput {
  categoryId: string;
  items: { name: string; qty: number; note?: string }[];
  qualityPref: QualityPref;
  note?: string;
  vehicle?: Vehicle;
  prescriptionUrl?: string;
  area: string;
  geo: Geo;
}
export interface SubmitListReplyInput {
  requestId: string;
  lineItems: { itemName: string; available: boolean; price?: number }[];
  note?: string;
}
export interface CreateSubscriptionInput {
  shopId: string;
  shopName: string;
  item: string;
  qty: number;
  frequency: 'weekly' | 'monthly' | 'custom';
  nextDate: string;
}
