/**
 * The typed api surface — every screen talks to this, never to Firebase directly.
 * Two implementations satisfy it (mock.ts, live.ts); config.USE_MOCKS picks one.
 * Methods map 1:1 to contract §4 functions; `stream*` are the ⚡ Firestore listeners.
 */
import type {
  BoostDoc,
  CatalogItem,
  CategoryDoc,
  ChatThread,
  CreateListRequestInput,
  CreatePaymentResult,
  CreateProfileInput,
  CreateRequestInput,
  CreateRequestResult,
  CreateSubscriptionInput,
  DisputeDoc,
  IdentifyPartResult,
  NotificationDoc,
  OnboardShopInput,
  OrderDoc,
  PriceBand,
  QualityLabel,
  ReferralDoc,
  ReplyDoc,
  RequestDoc,
  ShopDoc,
  ShopInsights,
  ShopOrderStatusUpdate,
  ShopProfileResult,
  StartKycInput,
  StartKycResult,
  SubmitListReplyInput,
  SubmitReplyInput,
  SubscriptionDoc,
  Vehicle,
  VehicleDoc,
  WalletDoc,
} from './types';

export type Unsubscribe = () => void;

export interface MilJaegaApi {
  // ── Auth / session ───────────────────────────────────────────────
  getCurrentUid(): string | null;
  onAuthChange(cb: (uid: string | null) => void): Unsubscribe;
  /** Start phone-number verification; returns an opaque verificationId. */
  startPhoneAuth(phoneE164: string): Promise<{ verificationId: string }>;
  /** Complete phone-number verification with the SMS code. */
  confirmPhoneAuth(verificationId: string, code: string): Promise<{ uid: string }>;
  signOut(): Promise<void>;

  // ── Profile & tokens (Part 2) ────────────────────────────────────
  createProfile(input: CreateProfileInput): Promise<{ uid: string }>;
  registerFcmToken(token: string): Promise<{ ok: boolean }>;
  getUser(uid: string): Promise<UserDocOrNull>;
  streamUser(uid: string, cb: (user: UserDocOrNull) => void): Unsubscribe;

  // ── Vehicles / My Garage (client Firestore CRUD) ─────────────────
  streamVehicles(uid: string, cb: (vehicles: VehicleDoc[]) => void): Unsubscribe;
  addVehicle(uid: string, v: Omit<VehicleDoc, 'id' | 'createdAt'>): Promise<{ id: string }>;
  updateVehicle(uid: string, id: string, v: Partial<Vehicle> & { label?: string }): Promise<void>;
  deleteVehicle(uid: string, id: string): Promise<void>;

  // ── Requests (Part 3) ────────────────────────────────────────────
  createRequest(input: CreateRequestInput): Promise<CreateRequestResult>;
  identifyPart(photoUrl: string, vehicle?: Vehicle): Promise<IdentifyPartResult>;
  getPriceBand(categoryId: string, item: string): Promise<PriceBand>;
  getRequest(requestId: string): Promise<RequestDoc | null>;
  streamMyRequests(uid: string, cb: (requests: RequestDoc[]) => void): Unsubscribe;
  streamReplies(requestId: string, cb: (replies: ReplyDoc[]) => void): Unsubscribe;
  listCategories(): Promise<CategoryDoc[]>;

  // ── Replies (Part 6, shop) ───────────────────────────────────────
  streamIncomingRequests(ownerUid: string, cb: (requests: RequestDoc[]) => void): Unsubscribe;
  submitReply(input: SubmitReplyInput): Promise<{ replyId: string }>;
  streamMyReplies(shopId: string, cb: (replies: (ReplyDoc & { requestId: string })[]) => void): Unsubscribe;

  // ── Orders / payment (Part 4) ────────────────────────────────────
  selectReplyAndCreatePayment(requestId: string, replyId: string): Promise<CreatePaymentResult>;
  getOrder(orderId: string): Promise<OrderDoc | null>;
  streamOrder(orderId: string, cb: (order: OrderDoc | null) => void): Unsubscribe;
  streamMyOrders(uid: string, cb: (orders: OrderDoc[]) => void): Unsubscribe;
  streamShopOrders(shopId: string, cb: (orders: OrderDoc[]) => void): Unsubscribe;
  confirmReceipt(orderId: string): Promise<{ ok: boolean }>;
  raiseDispute(
    orderId: string,
    reason: string,
    description?: string,
    extra?: { reasonCategory?: string; photos?: string[]; desiredOutcome?: 'refund' | 'replacement' },
  ): Promise<{ disputeId: string }>;
  getDispute(orderId: string): Promise<DisputeDoc | null>;

  // ── Orders (shop control, Part 6) ────────────────────────────────
  updateOrderStatus(orderId: string, newStatus: ShopOrderStatusUpdate): Promise<{ ok: boolean }>;
  verifyPickup(orderId: string, code: string): Promise<{ ok: boolean }>;
  cancelOrder(orderId: string, reason: string): Promise<{ ok: boolean }>;

  // ── Reviews (Part 4) ─────────────────────────────────────────────
  submitReview(orderId: string, rating: number, tags: string[], text?: string): Promise<{ reviewId: string }>;

  // ── Shop onboarding / profile (Part 6) ───────────────────────────
  onboardShop(input: OnboardShopInput): Promise<{ shopId: string }>;
  startKyc(input: StartKycInput): Promise<StartKycResult>;
  getShopProfile(shopId: string): Promise<ShopProfileResult | null>;
  getShop(shopId: string): Promise<ShopDoc | null>;
  streamMyShops(ownerUid: string, cb: (shops: ShopDoc[]) => void): Unsubscribe;
  setShopOnline(shopId: string, online: boolean): Promise<void>;

  // ── Notifications (Part 5) ───────────────────────────────────────
  streamNotifications(uid: string, cb: (items: NotificationDoc[]) => void): Unsubscribe;
  markNotificationRead(uid: string, notifId: string): Promise<void>;

  // ── Storage ──────────────────────────────────────────────────────
  uploadRequestPhoto(localPath: string): Promise<{ downloadUrl: string; storagePath: string }>;

  // ══ Feature expansion (frontend + mock only; live.ts throws) ═══════

  // ── Chat A18 / B13 ───────────────────────────────────────────────
  getChatThread(threadId: string): Promise<ChatThread | null>;
  streamChatThread(threadId: string, cb: (thread: ChatThread | null) => void): Unsubscribe;
  /** Open (or create) the chat thread attached to a reply/offer. */
  startChatFromReply(replyId: string): Promise<{ threadId: string }>;
  /** Shop side — open (or create) a chat thread for this shop. */
  getShopThread(shopId: string): Promise<{ threadId: string }>;
  sendChatMessage(
    threadId: string,
    msg: { from: 'customer' | 'shop'; text?: string; imageUrl?: string },
  ): Promise<{ messageId: string }>;

  // ── List requests / quotes A5b / B3b ─────────────────────────────
  createListRequest(input: CreateListRequestInput): Promise<CreateRequestResult>;
  submitListReply(input: SubmitListReplyInput): Promise<{ replyId: string }>;

  // ── Saved shops A19 ──────────────────────────────────────────────
  getSavedShops(uid: string): Promise<ShopDoc[]>;
  isShopSaved(uid: string, shopId: string): Promise<boolean>;
  toggleSaveShop(uid: string, shopId: string): Promise<{ saved: boolean }>;

  // ── Order again A19b ─────────────────────────────────────────────
  /** Direct order from one shop (no broadcast). Returns ids for the pay flow. */
  orderAgain(shopId: string, item: string, qty: number, note?: string): Promise<{ requestId: string; replyId: string }>;

  // ── Wallet A22 ───────────────────────────────────────────────────
  getWallet(uid: string): Promise<WalletDoc>;
  /** Redeem credits toward an order; returns the new balance. */
  applyCredits(uid: string, amount: number, note?: string): Promise<{ balance: number }>;

  // ── Refer & earn A23 ─────────────────────────────────────────────
  getReferral(uid: string): Promise<ReferralDoc>;

  // ── Subscriptions A24 / A24b ─────────────────────────────────────
  getSubscriptions(uid: string): Promise<SubscriptionDoc[]>;
  streamSubscriptions(uid: string, cb: (subs: SubscriptionDoc[]) => void): Unsubscribe;
  createSubscription(input: CreateSubscriptionInput): Promise<{ id: string }>;
  pauseSubscription(id: string): Promise<{ ok: boolean }>;
  resumeSubscription(id: string): Promise<{ ok: boolean }>;
  skipNextSubscription(id: string): Promise<{ ok: boolean }>;
  cancelSubscription(id: string): Promise<{ ok: boolean }>;

  // ── Catalog B10 / B11 ────────────────────────────────────────────
  getCatalog(shopId: string): Promise<CatalogItem[]>;
  streamCatalog(shopId: string, cb: (items: CatalogItem[]) => void): Unsubscribe;
  addCatalogItem(shopId: string, item: Omit<CatalogItem, 'id' | 'shopId'>): Promise<{ id: string }>;
  toggleCatalogAutoReply(shopId: string, itemId: string): Promise<{ autoReply: boolean }>;
  getCatalogAutoReply(shopId: string): Promise<boolean>;
  setCatalogAutoReply(shopId: string, on: boolean): Promise<{ on: boolean }>;

  // ── Shop insights B12 ────────────────────────────────────────────
  getShopInsights(shopId: string): Promise<ShopInsights>;

  // ── Boost B14 ────────────────────────────────────────────────────
  getBoost(shopId: string): Promise<BoostDoc | null>;
  createBoost(shopId: string, plan: string, perDay: number, days: number): Promise<{ ok: boolean }>;

  // ── Quality-label helper (shared with backend semantics) ─────────
  qualityLabelName(label: QualityLabel): string;
}

/** UserDoc import is kept local to avoid a cycle with types.ts naming. */
export type UserDocOrNull = import('./types').UserDoc | null;
