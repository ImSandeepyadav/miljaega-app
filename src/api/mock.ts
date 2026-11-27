/**
 * In-memory mock backend. Faithful to the contract shapes so the UI can run
 * with USE_MOCKS=true and no Firebase. Money in paise. Sample = bike parts.
 *
 * It is intentionally simple: arrays + a tiny pub/sub. Writes mutate the arrays
 * and re-emit to any registered stream listeners so ⚡ screens update live.
 */
import type { MilJaegaApi, Unsubscribe } from './contract';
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
  ReviewDoc,
  ShopDoc,
  ShopInsights,
  ShopOrderStatusUpdate,
  ShopProfileResult,
  StartKycInput,
  StartKycResult,
  SubmitListReplyInput,
  SubmitReplyInput,
  SubscriptionDoc,
  UserDoc,
  Vehicle,
  VehicleDoc,
  WalletDoc,
} from './types';

// A fixed clock base keeps mock timestamps deterministic across a session. Kept
// close to "now" so relative times ("5m ago") read realistically, not "557d ago".
let clock = 1_751_500_000_000; // ~ early Jul 2026
const now = () => (clock += 1000);
let seq = 0;
const id = (p: string) => `${p}_${(++seq).toString(36)}`;

const QUALITY_NAMES: Record<QualityLabel, string> = {
  genuine: 'Genuine (OEM)',
  oem: 'OEM',
  aftermarket: 'Aftermarket',
  local: 'Local',
};

// ── Seed reference data ──────────────────────────────────────────────
// General multi-category marketplace (design source of truth): Grocery, Pharmacy,
// Electronics, Hardware, Auto Parts. Auto Parts is the only vehicle/quality category.
const AREA = 'Sector 14, Gurugram';
const categories: CategoryDoc[] = [
  { id: 'grocery', name: 'Grocery & Kirana', active: true, liveAreas: [AREA] },
  { id: 'pharmacy', name: 'Pharmacy', active: true, liveAreas: [AREA] },
  { id: 'electronics', name: 'Electronics', active: true, liveAreas: [AREA] },
  { id: 'hardware', name: 'Hardware', active: true, liveAreas: [AREA] },
  { id: 'auto', name: 'Auto Parts', active: true, liveAreas: [AREA] },
];

const shops: ShopDoc[] = [
  {
    id: 'shop_sharma', ownerUid: 'owner_1', name: 'Sharma Electronics', phone: '+919810000001',
    categories: ['electronics', 'hardware'], area: AREA, geo: { lat: 28.459, lng: 77.026 },
    rating: 4.8, ratingCount: 214, ordersFulfilled: 512, avgReplyTimeMins: 6, repliesCount: 640,
    online: true, badges: ['verified', 'top_rated'], kycStatus: 'verified',
    bankLast4: '4421', createdAt: now(), updatedAt: now(),
  },
  {
    id: 'shop_gupta', ownerUid: 'owner_2', name: 'Gupta General Store', phone: '+919810000002',
    categories: ['grocery', 'hardware'], area: AREA, geo: { lat: 28.461, lng: 77.028 },
    rating: 4.6, ratingCount: 98, ordersFulfilled: 187, avgReplyTimeMins: 11, repliesCount: 240,
    online: true, badges: ['verified'], kycStatus: 'verified', bankLast4: '7788',
    createdAt: now(), updatedAt: now(),
  },
  {
    id: 'shop_nova', ownerUid: 'owner_3', name: 'Nova Mobiles', phone: '+919810000003',
    categories: ['electronics'], area: AREA, geo: { lat: 28.458, lng: 77.03 },
    rating: 4.9, ratingCount: 340, ordersFulfilled: 720, avgReplyTimeMins: 8, repliesCount: 800,
    online: true, badges: ['verified', 'top_rated'], kycStatus: 'verified', bankLast4: '1290',
    createdAt: now(), updatedAt: now(),
  },
  {
    id: 'shop_apollo', ownerUid: 'owner_4', name: 'Apollo Pharmacy', phone: '+919810000004',
    categories: ['pharmacy'], area: AREA, geo: { lat: 28.462, lng: 77.025 },
    rating: 4.9, ratingCount: 512, ordersFulfilled: 1024, avgReplyTimeMins: 5, repliesCount: 1200,
    online: true, badges: ['verified'], kycStatus: 'verified', bankLast4: '3344',
    createdAt: now(), updatedAt: now(),
  },
];

const priceBands = [
  { id: 'electronics|type-c charger 65w', item: 'Type-C charger 65W', categoryId: 'electronics', min: 59000, max: 68000, updatedAt: now() },
  { id: 'pharmacy|dolo 650 strip', item: 'Dolo 650 strip', categoryId: 'pharmacy', min: 3000, max: 3500, updatedAt: now() },
  { id: 'grocery|amul butter 500g', item: 'Amul butter 500g', categoryId: 'grocery', min: 27000, max: 29000, updatedAt: now() },
  { id: 'hardware|10mm drill bit', item: '10mm drill bit', categoryId: 'hardware', min: 12000, max: 18000, updatedAt: now() },
];

// ── Mutable state ────────────────────────────────────────────────────
const users: UserDoc[] = [];
const vehicles: Record<string, VehicleDoc[]> = {};
const requests: RequestDoc[] = [];
const replies: Record<string, ReplyDoc[]> = {}; // requestId -> replies
const orders: OrderDoc[] = [];
const reviews: ReviewDoc[] = [];
const disputes: DisputeDoc[] = [];
const notifications: Record<string, NotificationDoc[]> = {}; // uid -> items

// ── Feature-expansion state (frontend + mock only) ───────────────────
const savedShops: Record<string, string[]> = {}; // uid -> shopIds
const wallets: Record<string, WalletDoc> = {};
const referrals: Record<string, ReferralDoc> = {};
const subscriptions: SubscriptionDoc[] = [];
const subsSeeded = new Set<string>();
const catalogs: Record<string, CatalogItem[]> = {}; // shopId -> items
const catalogMaster: Record<string, boolean> = {}; // shopId -> auto-reply master
const boosts: Record<string, BoostDoc> = {};
const insights: Record<string, ShopInsights> = {};

// A18 / B13 — a couple of seeded chat threads so the chat renders populated.
const chatThreads: ChatThread[] = [
  {
    id: 'thr_sharma', shopId: shops[0].id, shopName: shops[0].name, customerUid: 'user_mock',
    offer: { item: 'Type-C charger 65W', price: 64000, readyBy: 'today', qualityLabel: 'genuine' },
    messages: [
      { id: id('msg'), from: 'customer', text: 'Is this the original 65W or compatible?', at: now() },
      { id: id('msg'), from: 'shop', text: 'Original 65W GaN, sealed box with bill. Warranty 6 months.', at: now() },
      { id: id('msg'), from: 'customer', text: 'Great, can you share a photo?', at: now() },
    ],
  },
  {
    id: 'thr_gupta', shopId: shops[1].id, shopName: shops[1].name, customerUid: 'user_mock',
    offer: { item: 'Aashirvaad Atta 5kg', price: 26500, readyBy: 'today' },
    messages: [{ id: id('msg'), from: 'shop', text: 'In stock — fresh stock, ready now.', at: now() }],
  },
];

// A5b / B3b — a demo multi-item (list) request with per-item quotes.
export const LIST_REQ_ID = 'req_list_demo';
requests.push({
  id: LIST_REQ_ID, customerUid: 'user_mock', item: 'Grocery list · 4 items', categoryId: 'grocery',
  vehicle: { make: '', model: '' }, qualityPref: 'any', mode: 'list',
  items: [
    { name: 'Aashirvaad Atta 5kg', qty: 1 },
    { name: 'Amul Butter 500g', qty: 2 },
    { name: 'Tata Salt 1kg', qty: 1 },
    { name: 'Surf Excel 1kg', qty: 1, note: 'Front-load' },
  ],
  area: 'Sector 14, Gurugram', geo: { lat: 28.4595, lng: 77.0266 }, status: 'open', replyCount: 2,
  shopsNotified: 2, notifiedShopIds: shops.map(s => s.id), notifiedOwnerUids: shops.map(s => s.ownerUid),
  createdAt: now(), expiresAt: now() + 24 * 3600 * 1000,
});
replies[LIST_REQ_ID] = [
  {
    id: id('rep'), shopId: shops[0].id, shopName: shops[0].name, shopRating: shops[0].rating,
    shopDistanceKm: 0.8, type: 'available', price: 59300, createdAt: now(),
    fillsCount: 3, fillsTotal: 4, note: 'Can source the missing one by evening.',
    lineItems: [
      { itemName: 'Aashirvaad Atta 5kg', available: true, price: 27500 },
      { itemName: 'Amul Butter 500g', available: true, price: 29000 },
      { itemName: 'Tata Salt 1kg', available: true, price: 2800 },
      { itemName: 'Surf Excel 1kg', available: false },
    ],
  },
  {
    id: id('rep'), shopId: shops[1].id, shopName: shops[1].name, shopRating: shops[1].rating,
    shopDistanceKm: 1.9, type: 'available', price: 83500, createdAt: now(),
    fillsCount: 4, fillsTotal: 4,
    lineItems: [
      { itemName: 'Aashirvaad Atta 5kg', available: true, price: 28000 },
      { itemName: 'Amul Butter 500g', available: true, price: 28500 },
      { itemName: 'Tata Salt 1kg', available: true, price: 3000 },
      { itemName: 'Surf Excel 1kg', available: true, price: 24000 },
    ],
  },
];

// ── Tiny pub/sub ─────────────────────────────────────────────────────
type Listener = () => void;
const listeners = new Set<Listener>();
function emit() {
  listeners.forEach(l => l());
}
function subscribe<T>(compute: () => T, cb: (v: T) => void): Unsubscribe {
  const run = () => cb(compute());
  listeners.add(run);
  run(); // emit current value immediately
  return () => listeners.delete(run);
}

let currentUid: string | null = null;
const authListeners = new Set<(uid: string | null) => void>();
function setUid(uid: string | null) {
  currentUid = uid;
  authListeners.forEach(l => l(uid));
}

const delay = <T>(v: T, ms = 250): Promise<T> =>
  new Promise(res => setTimeout(() => res(v), ms));

function pushNotif(uid: string, n: Omit<NotificationDoc, 'id' | 'read' | 'createdAt'>) {
  (notifications[uid] ??= []).unshift({ ...n, id: id('notif'), read: false, createdAt: now() });
  emit();
}

export function createMockApi(): MilJaegaApi {
  return {
    // ── Auth ─────────────────────────────────────────────
    getCurrentUid: () => currentUid,
    onAuthChange(cb) {
      authListeners.add(cb);
      cb(currentUid);
      return () => authListeners.delete(cb);
    },
    async startPhoneAuth() {
      return delay({ verificationId: id('vfy') });
    },
    async confirmPhoneAuth() {
      const uid = currentUid ?? id('user');
      setUid(uid);
      return delay({ uid });
    },
    async signOut() {
      setUid(null);
    },

    // ── Profile ──────────────────────────────────────────
    async createProfile(input: CreateProfileInput) {
      const uid = currentUid ?? id('user');
      setUid(uid);
      const existing = users.find(u => u.uid === uid);
      if (existing) {
        existing.name = input.name;
        existing.defaultArea = input.defaultArea;
        existing.defaultGeo = input.defaultGeo;
        existing.updatedAt = now();
      } else {
        users.push({
          id: uid, uid, name: input.name, defaultArea: input.defaultArea,
          defaultGeo: input.defaultGeo, fcmTokens: [], createdAt: now(), updatedAt: now(),
        });
      }
      emit();
      return delay({ uid });
    },
    async registerFcmToken(token: string) {
      const u = users.find(x => x.uid === currentUid);
      if (u && !u.fcmTokens.includes(token)) u.fcmTokens.push(token);
      return delay({ ok: true });
    },
    async getUser(uid: string) {
      return delay(users.find(u => u.uid === uid) ?? null);
    },
    streamUser(uid, cb) {
      return subscribe(() => users.find(u => u.uid === uid) ?? null, cb);
    },

    // ── Vehicles ─────────────────────────────────────────
    streamVehicles(uid, cb) {
      return subscribe(() => [...(vehicles[uid] ?? [])], cb);
    },
    async addVehicle(uid, v) {
      const doc: VehicleDoc = { ...v, id: id('veh'), createdAt: now() };
      (vehicles[uid] ??= []).push(doc);
      emit();
      return delay({ id: doc.id });
    },
    async updateVehicle(uid, vId, v) {
      const list = vehicles[uid] ?? [];
      const doc = list.find(x => x.id === vId);
      if (doc) Object.assign(doc, v);
      emit();
      return delay(undefined);
    },
    async deleteVehicle(uid, vId) {
      vehicles[uid] = (vehicles[uid] ?? []).filter(x => x.id !== vId);
      emit();
      return delay(undefined);
    },

    // ── Requests ─────────────────────────────────────────
    async createRequest(input: CreateRequestInput): Promise<CreateRequestResult> {
      const rid = id('req');
      const band = priceBands.find(
        b => b.categoryId === input.categoryId && b.item.toLowerCase() === input.item.toLowerCase(),
      );
      requests.unshift({
        id: rid, customerUid: currentUid ?? 'user_mock', item: input.item,
        categoryId: input.categoryId, vehicle: input.vehicle, partNo: input.partNo,
        photoUrl: input.photoUrl, qualityPref: input.qualityPref, note: input.note,
        mode: 'single', prescriptionUrl: input.prescriptionUrl,
        area: input.area, geo: input.geo, status: 'open', replyCount: 0, shopsNotified: 2,
        notifiedShopIds: shops.map(s => s.id), notifiedOwnerUids: shops.map(s => s.ownerUid),
        priceBand: band ? { min: band.min, max: band.max } : undefined,
        createdAt: now(), expiresAt: now() + 24 * 3600 * 1000,
      });
      replies[rid] = [];
      emit();
      // Simulate two shops replying after a short delay.
      setTimeout(() => seedReplies(rid, input), 1500);
      return delay({ requestId: rid, shopsNotified: 2 });
    },
    async identifyPart(_photoUrl: string, _vehicle?: Vehicle): Promise<IdentifyPartResult> {
      return delay({ suggestedItem: 'Type-C charger 65W', suggestedCategory: 'electronics', confidence: 0.82 }, 600);
    },
    async getPriceBand(categoryId: string, item: string): Promise<PriceBand> {
      const b = priceBands.find(
        x => x.categoryId === categoryId && x.item.toLowerCase() === item.toLowerCase(),
      );
      return delay(b ? { min: b.min, max: b.max } : { min: null, max: null });
    },
    async getRequest(rid) {
      return delay(requests.find(r => r.id === rid) ?? null);
    },
    streamMyRequests(uid, cb) {
      return subscribe(() => requests.filter(r => r.customerUid === uid), cb);
    },
    streamReplies(rid, cb) {
      return subscribe(() => [...(replies[rid] ?? [])], cb);
    },
    async listCategories() {
      return delay(categories.filter(c => c.active));
    },

    // ── Replies (shop) ───────────────────────────────────
    streamIncomingRequests(ownerUid, cb) {
      return subscribe(
        () => requests.filter(r => r.status === 'open' && r.notifiedOwnerUids.includes(ownerUid)),
        cb,
      );
    },
    async submitReply(input: SubmitReplyInput) {
      const shop = shops.find(s => s.ownerUid === currentUid) ?? shops[0];
      const replyId = id('rep');
      const req = requests.find(r => r.id === input.requestId);
      (replies[input.requestId] ??= []).push({
        id: replyId, shopId: shop.id, shopName: shop.name, shopRating: shop.rating,
        shopDistanceKm: 1.4, type: input.type, price: input.price, qualityLabel: input.qualityLabel,
        readyBy: input.readyBy, note: input.note, createdAt: now(),
      });
      if (req) req.replyCount = (replies[input.requestId] ?? []).length;
      emit();
      return delay({ replyId });
    },
    streamMyReplies(shopId, cb) {
      return subscribe(() => {
        const out: (ReplyDoc & { requestId: string })[] = [];
        for (const [rid, list] of Object.entries(replies)) {
          for (const r of list) if (r.shopId === shopId) out.push({ ...r, requestId: rid });
        }
        return out;
      }, cb);
    },

    // ── Orders / payment ─────────────────────────────────
    async selectReplyAndCreatePayment(rid, replyId): Promise<CreatePaymentResult> {
      const reply = (replies[rid] ?? []).find(r => r.id === replyId);
      const req = requests.find(r => r.id === rid);
      const amount = reply?.price ?? 50000;
      const orderId = id('ord');
      const pct = 6;
      const commissionAmount = Math.round((amount * pct) / 100);
      orders.unshift({
        id: orderId, requestId: rid, replyId, customerUid: currentUid ?? 'user_mock',
        shopId: reply?.shopId ?? shops[0].id, shopName: reply?.shopName ?? shops[0].name,
        item: req?.item ?? 'Part', qualityLabel: reply?.qualityLabel, vehicle: req?.vehicle ?? { make: '', model: '' },
        type: reply?.type === 'can_arrange' ? 'arrange' : 'in_stock', amount, commissionPct: pct,
        commissionAmount, shopPayout: amount - commissionAmount, status: 'AWAITING_PAYMENT',
        escrowState: 'held', pickupCode: '0000', razorpayOrderId: id('rzp'),
        readyBy: reply?.readyBy, timeline: [{ state: 'AWAITING_PAYMENT', at: now() }],
        createdAt: now(), updatedAt: now(),
      });
      emit();
      // Simulate the Razorpay webhook: capture → PAID_HELD + pickupCode shortly after.
      setTimeout(() => {
        const o = orders.find(x => x.id === orderId);
        if (o && o.status === 'AWAITING_PAYMENT') {
          advance(o, 'PAID_HELD', 'held');
          pushNotif(o.customerUid, {
            type: 'payment_held', title: 'Payment held safely',
            body: `Pickup code ready for ${o.item}.`, data: { orderId },
          });
        }
      }, 1600);
      return delay({ orderId, razorpayOrderId: id('rzp'), amount, keyId: 'rzp_test_mock' });
    },
    async getOrder(orderId) {
      return delay(orders.find(o => o.id === orderId) ?? null);
    },
    streamOrder(orderId, cb) {
      return subscribe(() => orders.find(o => o.id === orderId) ?? null, cb);
    },
    streamMyOrders(uid, cb) {
      return subscribe(() => orders.filter(o => o.customerUid === uid), cb);
    },
    streamShopOrders(shopId, cb) {
      return subscribe(() => orders.filter(o => o.shopId === shopId), cb);
    },
    async confirmReceipt(orderId) {
      const o = orders.find(x => x.id === orderId);
      if (o) advance(o, 'COMPLETED', 'released');
      return delay({ ok: true });
    },
    async raiseDispute(orderId, reason, description, extra) {
      const o = orders.find(x => x.id === orderId);
      const disputeId = id('dsp');
      if (o) {
        disputes.push({
          id: disputeId, orderId, customerUid: o.customerUid, shopId: o.shopId, reason,
          description, reasonCategory: extra?.reasonCategory, photos: extra?.photos,
          desiredOutcome: extra?.desiredOutcome, status: 'open', previousStatus: o.status,
          createdAt: now(),
        });
        advance(o, 'DISPUTED');
      }
      return delay({ disputeId });
    },
    async getDispute(orderId) {
      return delay(disputes.find(d => d.orderId === orderId) ?? null);
    },

    // ── Orders (shop control) ────────────────────────────
    async updateOrderStatus(orderId, newStatus: ShopOrderStatusUpdate) {
      const o = orders.find(x => x.id === orderId);
      if (o) advance(o, newStatus);
      return delay({ ok: true });
    },
    async verifyPickup(orderId, code) {
      const o = orders.find(x => x.id === orderId);
      if (!o || o.pickupCode !== code) return delay({ ok: false });
      advance(o, 'COLLECTED');
      return delay({ ok: true });
    },
    async cancelOrder(orderId, _reason) {
      const o = orders.find(x => x.id === orderId);
      if (o) advance(o, 'CANCELLED', 'refunded');
      return delay({ ok: true });
    },

    // ── Reviews ──────────────────────────────────────────
    async submitReview(orderId, rating, tags, text) {
      const o = orders.find(x => x.id === orderId);
      const reviewId = id('rev');
      if (o) {
        reviews.push({
          id: reviewId, orderId, shopId: o.shopId, customerUid: o.customerUid,
          rating, tags, text, createdAt: now(),
        });
      }
      return delay({ reviewId });
    },

    // ── Shop onboarding ──────────────────────────────────
    async onboardShop(input: OnboardShopInput) {
      const shopId = id('shop');
      shops.push({
        id: shopId, ownerUid: currentUid ?? 'owner_mock', name: input.name, phone: input.phone,
        categories: input.categories, area: input.area, geo: input.geo, rating: 0, ratingCount: 0,
        ordersFulfilled: 0, avgReplyTimeMins: 0, repliesCount: 0, online: false, badges: [],
        kycStatus: 'pending', createdAt: now(), updatedAt: now(),
      });
      emit();
      return delay({ shopId });
    },
    async startKyc(input: StartKycInput): Promise<StartKycResult> {
      const shop = shops.find(s => s.id === input.shopId);
      if (shop) {
        shop.kycStatus = 'verified';
        shop.razorpayLinkedAccountId = id('la');
        shop.bankLast4 = input.bank.acc.slice(-4);
        shop.badges = Array.from(new Set([...shop.badges, 'verified']));
        emit();
      }
      return delay({ ok: true, kycStatus: 'verified', linkedAccountId: shop?.razorpayLinkedAccountId });
    },
    async getShopProfile(shopId): Promise<ShopProfileResult | null> {
      const s = shops.find(x => x.id === shopId);
      if (!s) return delay(null);
      return delay({
        id: s.id, name: s.name, area: s.area, rating: s.rating, ratingCount: s.ratingCount,
        ordersFulfilled: s.ordersFulfilled, avgReplyTimeMins: s.avgReplyTimeMins, badges: s.badges,
        recentReviews: reviews.filter(r => r.shopId === shopId).slice(0, 5),
      });
    },
    async getShop(shopId) {
      return delay(shops.find(s => s.id === shopId) ?? null);
    },
    streamMyShops(ownerUid, cb) {
      return subscribe(() => shops.filter(s => s.ownerUid === ownerUid), cb);
    },
    async setShopOnline(shopId, online) {
      const s = shops.find(x => x.id === shopId);
      if (s) { s.online = online; emit(); }
      return delay(undefined);
    },

    // ── Notifications ────────────────────────────────────
    streamNotifications(uid, cb) {
      return subscribe(() => [...(notifications[uid] ?? [])], cb);
    },
    async markNotificationRead(uid, notifId) {
      const n = (notifications[uid] ?? []).find(x => x.id === notifId);
      if (n) { n.read = true; emit(); }
      return delay(undefined);
    },

    // ── Storage ──────────────────────────────────────────
    async uploadRequestPhoto(localPath) {
      return delay({ downloadUrl: localPath, storagePath: `requests/mock/part.jpg` });
    },

    // ══ Feature expansion (frontend + mock only) ═════════════════════

    // ── Chat A18 / B13 ───────────────────────────────────
    async getChatThread(threadId) {
      return delay(chatThreads.find(tr => tr.id === threadId) ?? null);
    },
    streamChatThread(threadId, cb) {
      return subscribe(() => chatThreads.find(tr => tr.id === threadId) ?? null, cb);
    },
    async startChatFromReply(replyId) {
      let thread = chatThreads.find(tr => tr.replyId === replyId);
      if (!thread) {
        let reply: ReplyDoc | undefined;
        let item = 'your item';
        for (const [rid, list] of Object.entries(replies)) {
          const r = list.find(x => x.id === replyId);
          if (r) { reply = r; item = requests.find(rq => rq.id === rid)?.item ?? item; break; }
        }
        thread = {
          id: id('thr'), replyId, shopId: reply?.shopId ?? shops[0].id,
          shopName: reply?.shopName ?? shops[0].name, customerUid: currentUid ?? 'user_mock',
          offer: { item, price: reply?.price, readyBy: reply?.readyBy, qualityLabel: reply?.qualityLabel },
          messages: [],
        };
        chatThreads.push(thread);
        emit();
      }
      return delay({ threadId: thread.id });
    },
    async getShopThread(shopId) {
      let thread = chatThreads.find(tr => tr.shopId === shopId);
      if (!thread) {
        const shop = shops.find(s => s.id === shopId);
        thread = { id: id('thr'), shopId, shopName: shop?.name ?? 'Shop', customerUid: 'user_mock', messages: [] };
        chatThreads.push(thread);
        emit();
      }
      return delay({ threadId: thread.id });
    },
    async sendChatMessage(threadId, msg) {
      const thread = chatThreads.find(tr => tr.id === threadId);
      const messageId = id('msg');
      if (thread) {
        thread.messages.push({ id: messageId, from: msg.from, text: msg.text, imageUrl: msg.imageUrl, at: now() });
        emit();
        // Simulate the counterpart replying to a customer message.
        if (msg.from === 'customer') {
          setTimeout(() => {
            thread.messages.push({ id: id('msg'), from: 'shop', text: 'Sure — let me check and confirm.', at: now() });
            emit();
          }, 1200);
        }
      }
      return delay({ messageId });
    },

    // ── List requests / quotes A5b / B3b ─────────────────
    async createListRequest(input: CreateListRequestInput): Promise<CreateRequestResult> {
      const rid = id('req');
      requests.unshift({
        id: rid, customerUid: currentUid ?? 'user_mock', item: `${input.items.length} items`,
        categoryId: input.categoryId, vehicle: input.vehicle ?? { make: '', model: '' },
        qualityPref: input.qualityPref, note: input.note, prescriptionUrl: input.prescriptionUrl,
        mode: 'list', items: input.items, area: input.area, geo: input.geo, status: 'open',
        replyCount: 0, shopsNotified: 2, notifiedShopIds: shops.map(s => s.id),
        notifiedOwnerUids: shops.map(s => s.ownerUid), createdAt: now(), expiresAt: now() + 24 * 3600 * 1000,
      });
      replies[rid] = [];
      emit();
      setTimeout(() => seedListReplies(rid), 1500);
      return delay({ requestId: rid, shopsNotified: 2 });
    },
    async submitListReply(input: SubmitListReplyInput) {
      const shop = shops.find(s => s.ownerUid === currentUid) ?? shops[0];
      const replyId = id('rep');
      const filled = input.lineItems.filter(l => l.available);
      const total = filled.reduce((s, l) => s + (l.price ?? 0), 0);
      (replies[input.requestId] ??= []).push({
        id: replyId, shopId: shop.id, shopName: shop.name, shopRating: shop.rating,
        shopDistanceKm: 1.4, type: 'available', price: total, note: input.note,
        lineItems: input.lineItems, fillsCount: filled.length, fillsTotal: input.lineItems.length,
        createdAt: now(),
      });
      const req = requests.find(r => r.id === input.requestId);
      if (req) req.replyCount = (replies[input.requestId] ?? []).length;
      emit();
      return delay({ replyId });
    },

    // ── Saved shops A19 ──────────────────────────────────
    async getSavedShops(uid) {
      const ids = ensureSaved(uid);
      return delay(shops.filter(s => ids.includes(s.id)));
    },
    async isShopSaved(uid, shopId) {
      return delay(ensureSaved(uid).includes(shopId));
    },
    async toggleSaveShop(uid, shopId) {
      const ids = ensureSaved(uid);
      const i = ids.indexOf(shopId);
      const saved = i < 0;
      if (saved) ids.push(shopId); else ids.splice(i, 1);
      emit();
      return delay({ saved });
    },

    // ── Order again A19b ─────────────────────────────────
    async orderAgain(shopId, item, qty, note) {
      const shop = shops.find(s => s.id === shopId) ?? shops[0];
      const rid = id('req');
      requests.unshift({
        id: rid, customerUid: currentUid ?? 'user_mock', item, categoryId: shop.categories[0] ?? 'grocery',
        vehicle: { make: '', model: '' }, qualityPref: 'any', mode: 'single',
        note: note ?? (qty > 1 ? `Qty ${qty}` : undefined), area: shop.area, geo: shop.geo,
        status: 'open', replyCount: 1, shopsNotified: 1, notifiedShopIds: [shop.id],
        notifiedOwnerUids: [shop.ownerUid], createdAt: now(), expiresAt: now() + 24 * 3600 * 1000,
      });
      const replyId = id('rep');
      replies[rid] = [{
        id: replyId, shopId: shop.id, shopName: shop.name, shopRating: shop.rating, shopDistanceKm: 0.8,
        type: 'available', price: 27800 * Math.max(1, qty), qualityLabel: 'genuine', readyBy: 'today',
        note: 'Ready for you.', createdAt: now(),
      }];
      emit();
      return delay({ requestId: rid, replyId });
    },

    // ── Wallet A22 ───────────────────────────────────────
    async getWallet(uid) {
      const w = ensureWallet(uid);
      return delay({ ...w, transactions: [...w.transactions] });
    },
    async applyCredits(uid, amount, note) {
      const w = ensureWallet(uid);
      const spend = Math.max(0, Math.min(amount, w.balance));
      w.balance -= spend;
      w.transactions.unshift({ id: id('wtx'), type: 'spend', amount: spend, note: note ?? 'Applied to order', at: now() });
      emit();
      return delay({ balance: w.balance });
    },

    // ── Refer & earn A23 ─────────────────────────────────
    async getReferral(uid) {
      return delay(ensureReferral(uid));
    },

    // ── Subscriptions A24 / A24b ─────────────────────────
    async getSubscriptions(uid) {
      return delay(ensureSubs(uid));
    },
    streamSubscriptions(uid, cb) {
      ensureSubs(uid);
      return subscribe(() => subscriptions.filter(s => s.uid === uid), cb);
    },
    async createSubscription(input: CreateSubscriptionInput) {
      const subId = id('sub');
      subscriptions.unshift({
        id: subId, uid: currentUid ?? 'user_mock', shopId: input.shopId, shopName: input.shopName,
        item: input.item, qty: input.qty, frequency: input.frequency, nextDate: input.nextDate, status: 'active',
      });
      emit();
      return delay({ id: subId });
    },
    async pauseSubscription(subId) {
      const s = subscriptions.find(x => x.id === subId);
      if (s) { s.status = 'paused'; emit(); }
      return delay({ ok: !!s });
    },
    async resumeSubscription(subId) {
      const s = subscriptions.find(x => x.id === subId);
      if (s) { s.status = 'active'; emit(); }
      return delay({ ok: !!s });
    },
    async skipNextSubscription(subId) {
      const s = subscriptions.find(x => x.id === subId);
      if (s) {
        const d = new Date(s.nextDate);
        d.setDate(d.getDate() + (s.frequency === 'weekly' ? 7 : 30));
        s.nextDate = d.toISOString().slice(0, 10);
        emit();
      }
      return delay({ ok: !!s });
    },
    async cancelSubscription(subId) {
      const i = subscriptions.findIndex(x => x.id === subId);
      if (i >= 0) { subscriptions.splice(i, 1); emit(); }
      return delay({ ok: i >= 0 });
    },

    // ── Catalog B10 / B11 ────────────────────────────────
    async getCatalog(shopId) {
      return delay([...ensureCatalog(shopId)]);
    },
    streamCatalog(shopId, cb) {
      ensureCatalog(shopId);
      return subscribe(() => [...(catalogs[shopId] ?? [])], cb);
    },
    async addCatalogItem(shopId, item) {
      const cid = id('cat');
      ensureCatalog(shopId).push({ ...item, id: cid, shopId });
      emit();
      return delay({ id: cid });
    },
    async toggleCatalogAutoReply(shopId, itemId) {
      const it = ensureCatalog(shopId).find(x => x.id === itemId);
      if (it) { it.autoReply = !it.autoReply; emit(); }
      return delay({ autoReply: it?.autoReply ?? false });
    },
    async getCatalogAutoReply(shopId) {
      return delay(catalogMaster[shopId] ?? true);
    },
    async setCatalogAutoReply(shopId, on) {
      catalogMaster[shopId] = on;
      emit();
      return delay({ on });
    },

    // ── Shop insights B12 ────────────────────────────────
    async getShopInsights(shopId) {
      return delay(ensureInsights(shopId));
    },

    // ── Boost B14 ────────────────────────────────────────
    async getBoost(shopId) {
      return delay(boosts[shopId] ?? (shopId === shops[0].id ? ensureBoost(shopId) : null));
    },
    async createBoost(shopId, plan, perDay, days) {
      boosts[shopId] = { shopId, plan, perDay, active: true, until: now() + days * 86400000 };
      emit();
      return delay({ ok: true });
    },

    qualityLabelName: (label) => QUALITY_NAMES[label],
  };
}

// ── Simulation helpers ───────────────────────────────────────────────
function advance(o: OrderDoc, status: OrderDoc['status'], escrow?: OrderDoc['escrowState']) {
  o.status = status;
  if (escrow) o.escrowState = escrow;
  if (status === 'PAID_HELD' && o.pickupCode === '0000') {
    o.pickupCode = String(1000 + ((seq * 7) % 9000));
  }
  o.timeline.push({ state: status, at: now() });
  o.updatedAt = now();
  emit();
}

function seedReplies(rid: string, input: CreateRequestInput) {
  const req = requests.find(r => r.id === rid);
  if (!req || req.status !== 'open') return;
  const band = priceBands.find(
    b => b.categoryId === input.categoryId && b.item.toLowerCase() === input.item.toLowerCase(),
  );
  const base = band ? Math.round((band.min + band.max) / 2) : 60000;
  (replies[rid] ??= []).push(
    {
      id: id('rep'), shopId: shops[0].id, shopName: shops[0].name, shopRating: shops[0].rating,
      shopDistanceKm: 1.2, type: 'available', price: base, qualityLabel: 'genuine',
      readyBy: 'today', note: 'In stock, ready now.', createdAt: now(),
    },
    {
      id: id('rep'), shopId: shops[1].id, shopName: shops[1].name, shopRating: shops[1].rating,
      shopDistanceKm: 2.1, type: 'can_arrange', price: Math.round(base * 0.85),
      qualityLabel: 'aftermarket', readyBy: '2_days', note: 'Can arrange — ready in 2 days.', createdAt: now(),
    },
  );
  req.replyCount = replies[rid].length;
  pushNotif(req.customerUid, {
    type: 'reply', title: 'New replies for your part', body: `${req.item} · 2 shops replied`,
    data: { requestId: rid },
  });
  emit();
}

// ── Feature-expansion seed helpers (lazy, per-uid / per-shop) ─────────
function ensureSaved(uid: string): string[] {
  return (savedShops[uid] ??= [shops[0].id]);
}

function ensureWallet(uid: string): WalletDoc {
  return (wallets[uid] ??= {
    uid, balance: 15000,
    transactions: [
      { id: id('wtx'), type: 'earn', amount: 10000, note: 'Welcome credit', at: now() },
      { id: id('wtx'), type: 'earn', amount: 10000, note: 'Referral bonus · Ravi joined', at: now() },
      { id: id('wtx'), type: 'spend', amount: 5000, note: 'Applied to Type-C charger order', at: now() },
    ],
  });
}

function ensureReferral(uid: string): ReferralDoc {
  return (referrals[uid] ??= {
    uid, code: 'MILJA100', reward: 10000,
    invited: [
      { name: 'Ravi Kumar', status: 'rewarded' },
      { name: 'Sunita Sharma', status: 'first_order' },
      { name: 'Amit Verma', status: 'joined' },
    ],
  });
}

function ensureSubs(uid: string): SubscriptionDoc[] {
  if (!subsSeeded.has(uid)) {
    subsSeeded.add(uid);
    subscriptions.push(
      {
        id: id('sub'), uid, shopId: shops[3].id, shopName: shops[3].name, item: 'Dolo 650 strip',
        qty: 2, frequency: 'monthly', nextDate: '2026-08-04', status: 'active',
      },
      {
        id: id('sub'), uid, shopId: shops[1].id, shopName: shops[1].name, item: 'Amul butter 500g',
        qty: 2, frequency: 'weekly', nextDate: '2026-07-11', status: 'active',
      },
    );
  }
  return subscriptions.filter(s => s.uid === uid);
}

function ensureCatalog(shopId: string): CatalogItem[] {
  return (catalogs[shopId] ??= [
    { id: id('cat'), shopId, name: 'Type-C charger 65W', price: 64000, qualityLabel: 'genuine', readyBy: 'today', autoReply: true },
    { id: id('cat'), shopId, name: 'Amul butter 500g', price: 27800, qualityLabel: 'genuine', readyBy: 'today', autoReply: true },
    { id: id('cat'), shopId, name: 'Dolo 650 strip', price: 3200, qualityLabel: 'genuine', readyBy: 'today', autoReply: false },
    { id: id('cat'), shopId, name: 'LED bulb 9W', price: 12000, qualityLabel: 'aftermarket', readyBy: 'today', autoReply: true },
    { id: id('cat'), shopId, name: '10mm drill bit', price: 15000, qualityLabel: 'local', readyBy: '2_days', autoReply: false },
  ]);
}

function ensureInsights(shopId: string): ShopInsights {
  return (insights[shopId] ??= {
    winRatePct: 62, avgReplyMins: 7, received: 48, replied: 41, missed: 7,
    topItems: [
      { name: 'Type-C charger 65W', count: 14 },
      { name: 'Amul butter 500g', count: 11 },
      { name: 'Dolo 650 strip', count: 8 },
      { name: 'LED bulb 9W', count: 6 },
    ],
  });
}

function ensureBoost(shopId: string): BoostDoc {
  return (boosts[shopId] ??= { shopId, plan: 'Standard', perDay: 4900, active: true, until: now() + 5 * 86400000 });
}

// Generate per-item quotes for a freshly created list request (A5b / B3b).
function seedListReplies(rid: string) {
  const req = requests.find(r => r.id === rid);
  if (!req || req.status !== 'open' || !req.items) return;
  const priceFor = (i: number) => 2000 + ((i + 1) * 3700) % 30000;
  const build = (drop: number | null, jitter: number) =>
    req.items!.map((it, i) => ({
      itemName: it.name,
      available: i !== drop,
      price: i === drop ? undefined : priceFor(i) + jitter,
    }));
  const mk = (shopIdx: number, drop: number | null, jitter: number, note?: string): ReplyDoc => {
    const line = build(drop, jitter);
    const filled = line.filter(l => l.available);
    return {
      id: id('rep'), shopId: shops[shopIdx].id, shopName: shops[shopIdx].name,
      shopRating: shops[shopIdx].rating, shopDistanceKm: shopIdx === 0 ? 0.8 : 1.9,
      type: 'available', price: filled.reduce((s, l) => s + (l.price ?? 0), 0), note,
      lineItems: line, fillsCount: filled.length, fillsTotal: line.length, createdAt: now(),
    };
  };
  (replies[rid] ??= []).push(
    mk(0, req.items.length > 1 ? req.items.length - 1 : null, 0, 'Can source the missing one by evening.'),
    mk(1, null, 500),
  );
  req.replyCount = replies[rid].length;
  pushNotif(req.customerUid, {
    type: 'reply', title: 'Quotes for your list', body: `${req.item} · 2 shops replied`,
    data: { requestId: rid },
  });
  emit();
}
