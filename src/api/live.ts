/**
 * Live Firebase implementation of MilJaegaApi (modular API, RNFirebase v25).
 * Reads normalize Firestore Timestamps -> epoch millis and attach `id`.
 * Callables target region asia-south1 (see firebase.ts / backend).
 *
 * Only active when config.USE_MOCKS === false. Requires the native Firebase
 * config files to be present (see docs/GO-LIVE.md).
 */
import {
  onAuthStateChanged,
  signInWithPhoneNumber,
  signOut as fbSignOut,
  type ConfirmationResult,
} from '@react-native-firebase/auth';
import {
  collection,
  collectionGroup,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  query,
  where,
  orderBy,
  addDoc,
  updateDoc,
  deleteDoc,
  serverTimestamp,
  type Query,
  type DocumentReference,
  type DocumentSnapshot,
  type QueryDocumentSnapshot,
  type DocumentData,
} from '@react-native-firebase/firestore';
import { putFile, ref as storageChild, getDownloadURL } from '@react-native-firebase/storage';
import { authRef, firestoreRef, storageRef, callable } from './firebase';
import type { MilJaegaApi, Unsubscribe } from './contract';
import type {
  CategoryDoc,
  CreatePaymentResult,
  CreateProfileInput,
  CreateRequestInput,
  CreateRequestResult,
  DisputeDoc,
  IdentifyPartResult,
  NotificationDoc,
  OnboardShopInput,
  OrderDoc,
  PriceBand,
  QualityLabel,
  ReplyDoc,
  RequestDoc,
  ShopDoc,
  ShopOrderStatusUpdate,
  ShopProfileResult,
  StartKycInput,
  StartKycResult,
  SubmitReplyInput,
  UserDoc,
  Vehicle,
  VehicleDoc,
} from './types';

type AnyDoc = DocumentData;
/** Structural timestamp — anything with toMillis(). Avoids importing Timestamp. */
type HasMillis = { toMillis: () => number };
const isTs = (v: unknown): v is HasMillis =>
  !!v && typeof (v as HasMillis).toMillis === 'function';

const QUALITY_NAMES: Record<QualityLabel, string> = {
  genuine: 'Genuine (OEM)', oem: 'OEM', aftermarket: 'Aftermarket', local: 'Local',
};

const millis = (v: unknown): number => (isTs(v) ? v.toMillis() : typeof v === 'number' ? v : 0);

/**
 * Feature-expansion methods (chat, wallet, referrals, subscriptions, catalog,
 * insights, boost, list quotes, saved shops) are frontend + mock only — they
 * have no Firebase backend yet. In live mode they throw so nothing silently
 * misbehaves; the app runs entirely on the mock while USE_MOCKS === true.
 */
const notLive = (m: string): Error =>
  new Error(`${m}() is a mock-only feature and is not wired to the live backend yet.`);

/** Convert a snapshot to a typed doc: attach id + normalize timestamp fields. */
function mapDoc<T>(s: QueryDocumentSnapshot | DocumentSnapshot): T {
  const raw = (s.data() ?? {}) as AnyDoc;
  const out: AnyDoc = { id: s.id };
  for (const [k, val] of Object.entries(raw)) {
    if (isTs(val)) {
      out[k] = val.toMillis();
    } else if (k === 'timeline' && Array.isArray(val)) {
      out[k] = val.map(e => ({ ...e, at: millis(e.at) }));
    } else {
      out[k] = val;
    }
  }
  return out as T;
}

export function createLiveApi(): MilJaegaApi {
  const db = () => firestoreRef();
  const col = (path: string) => collection(db(), path);
  const document = (path: string, ...seg: string[]) => doc(db(), path, ...seg);

  const streamCol = <T>(q: Query, cb: (rows: T[]) => void): Unsubscribe =>
    onSnapshot(q, snap => cb(snap.docs.map(d => mapDoc<T>(d))), () => cb([]));

  const streamDoc = <T>(
    ref: DocumentReference,
    cb: (row: T | null) => void,
  ): Unsubscribe =>
    onSnapshot(ref, s => cb(s.data() ? mapDoc<T>(s) : null), () => cb(null));

  // Phone-auth confirmations kept by synthetic verificationId.
  const confirmations = new Map<string, ConfirmationResult>();
  let vfyCounter = 0;

  const call = {
    createProfile: callable<CreateProfileInput, { uid: string }>('createProfile'),
    registerFcmToken: callable<{ token: string }, { ok: boolean }>('registerFcmToken'),
    createRequest: callable<CreateRequestInput, CreateRequestResult>('createRequest'),
    identifyPart: callable<{ photoUrl: string; vehicle?: Vehicle }, IdentifyPartResult>('identifyPart'),
    getPriceBand: callable<{ categoryId: string; item: string }, PriceBand>('getPriceBand'),
    submitReply: callable<SubmitReplyInput, { replyId: string }>('submitReply'),
    selectReplyAndCreatePayment: callable<{ requestId: string; replyId: string }, CreatePaymentResult>('selectReplyAndCreatePayment'),
    confirmReceipt: callable<{ orderId: string }, { ok: boolean }>('confirmReceipt'),
    raiseDispute: callable<{ orderId: string; reason: string; description?: string }, { disputeId: string }>('raiseDispute'),
    updateOrderStatus: callable<{ orderId: string; newStatus: ShopOrderStatusUpdate }, { ok: boolean }>('updateOrderStatus'),
    verifyPickup: callable<{ orderId: string; code: string }, { ok: boolean }>('verifyPickup'),
    cancelOrder: callable<{ orderId: string; reason: string }, { ok: boolean }>('cancelOrder'),
    submitReview: callable<{ orderId: string; rating: number; tags: string[]; text?: string }, { reviewId: string }>('submitReview'),
    onboardShop: callable<OnboardShopInput, { shopId: string }>('onboardShop'),
    startKyc: callable<StartKycInput, StartKycResult>('startKyc'),
    getShopProfile: callable<{ shopId: string }, ShopProfileResult>('getShopProfile'),
  };

  return {
    // ── Auth ─────────────────────────────────────────────
    getCurrentUid: () => authRef().currentUser?.uid ?? null,
    onAuthChange(cb) {
      return onAuthStateChanged(authRef(), u => cb(u?.uid ?? null));
    },
    async startPhoneAuth(phoneE164) {
      const confirmation = await signInWithPhoneNumber(authRef(), phoneE164);
      const verificationId = `vfy_${++vfyCounter}`;
      confirmations.set(verificationId, confirmation);
      return { verificationId };
    },
    async confirmPhoneAuth(verificationId, code) {
      const confirmation = confirmations.get(verificationId);
      if (!confirmation) throw new Error('Verification session expired. Request a new code.');
      const cred = await confirmation.confirm(code);
      confirmations.delete(verificationId);
      const uid = cred?.user.uid;
      if (!uid) throw new Error('Verification failed.');
      return { uid };
    },
    async signOut() {
      await fbSignOut(authRef());
    },

    // ── Profile ──────────────────────────────────────────
    createProfile: input => call.createProfile(input),
    registerFcmToken: token => call.registerFcmToken({ token }),
    async getUser(uid) {
      const s = await getDoc(document('users', uid));
      return s.data() ? mapDoc<UserDoc>(s) : null;
    },
    streamUser(uid, cb) {
      return streamDoc<UserDoc>(document('users', uid), cb);
    },

    // ── Vehicles ─────────────────────────────────────────
    streamVehicles(uid, cb) {
      return streamCol<VehicleDoc>(
        query(col(`users/${uid}/vehicles`), orderBy('createdAt', 'desc')),
        cb,
      );
    },
    async addVehicle(uid, v) {
      const r = await addDoc(col(`users/${uid}/vehicles`), { ...v, createdAt: serverTimestamp() });
      return { id: r.id };
    },
    async updateVehicle(uid, id, v) {
      await updateDoc(document(`users/${uid}/vehicles`, id), v as AnyDoc);
    },
    async deleteVehicle(uid, id) {
      await deleteDoc(document(`users/${uid}/vehicles`, id));
    },

    // ── Requests ─────────────────────────────────────────
    createRequest: input => call.createRequest(input),
    identifyPart: (photoUrl, vehicle) => call.identifyPart({ photoUrl, vehicle }),
    getPriceBand: (categoryId, item) => call.getPriceBand({ categoryId, item }),
    async getRequest(rid) {
      const s = await getDoc(document('requests', rid));
      return s.data() ? mapDoc<RequestDoc>(s) : null;
    },
    streamMyRequests(uid, cb) {
      return streamCol<RequestDoc>(
        query(col('requests'), where('customerUid', '==', uid), orderBy('createdAt', 'desc')),
        cb,
      );
    },
    streamReplies(rid, cb) {
      return streamCol<ReplyDoc>(
        query(col(`requests/${rid}/replies`), orderBy('createdAt', 'asc')),
        cb,
      );
    },
    async listCategories() {
      const s = await getDocs(query(col('categories'), where('active', '==', true)));
      return s.docs.map(d => mapDoc<CategoryDoc>(d));
    },

    // ── Replies (shop) ───────────────────────────────────
    streamIncomingRequests(ownerUid, cb) {
      return streamCol<RequestDoc>(
        query(
          col('requests'),
          where('notifiedOwnerUids', 'array-contains', ownerUid),
          where('status', '==', 'open'),
          orderBy('createdAt', 'desc'),
        ),
        cb,
      );
    },
    submitReply: input => call.submitReply(input),
    streamMyReplies(shopId, cb) {
      return streamCol<ReplyDoc & { requestId: string }>(
        query(collectionGroup(db(), 'replies'), where('shopId', '==', shopId)),
        rows => cb(rows.map(r => ({ ...r, requestId: (r as unknown as { requestId?: string }).requestId ?? '' }))),
      );
    },

    // ── Orders / payment ─────────────────────────────────
    selectReplyAndCreatePayment: (requestId, replyId) =>
      call.selectReplyAndCreatePayment({ requestId, replyId }),
    async getOrder(orderId) {
      const s = await getDoc(document('orders', orderId));
      return s.data() ? mapDoc<OrderDoc>(s) : null;
    },
    streamOrder(orderId, cb) {
      return streamDoc<OrderDoc>(document('orders', orderId), cb);
    },
    streamMyOrders(uid, cb) {
      return streamCol<OrderDoc>(
        query(col('orders'), where('customerUid', '==', uid), orderBy('createdAt', 'desc')),
        cb,
      );
    },
    streamShopOrders(shopId, cb) {
      return streamCol<OrderDoc>(
        query(col('orders'), where('shopId', '==', shopId), orderBy('createdAt', 'desc')),
        cb,
      );
    },
    confirmReceipt: orderId => call.confirmReceipt({ orderId }),
    raiseDispute: (orderId, reason, description) => call.raiseDispute({ orderId, reason, description }),
    async getDispute(orderId) {
      const s = await getDocs(query(col('disputes'), where('orderId', '==', orderId)));
      return s.empty ? null : mapDoc<DisputeDoc>(s.docs[0]);
    },

    // ── Orders (shop control) ────────────────────────────
    updateOrderStatus: (orderId, newStatus) => call.updateOrderStatus({ orderId, newStatus }),
    verifyPickup: (orderId, code) => call.verifyPickup({ orderId, code }),
    cancelOrder: (orderId, reason) => call.cancelOrder({ orderId, reason }),

    // ── Reviews ──────────────────────────────────────────
    submitReview: (orderId, rating, tags, text) => call.submitReview({ orderId, rating, tags, text }),

    // ── Shop onboarding ──────────────────────────────────
    onboardShop: input => call.onboardShop(input),
    startKyc: input => call.startKyc(input),
    async getShopProfile(shopId) {
      try {
        return await call.getShopProfile({ shopId });
      } catch {
        return null;
      }
    },
    async getShop(shopId) {
      const s = await getDoc(document('shops', shopId));
      return s.data() ? mapDoc<ShopDoc>(s) : null;
    },
    streamMyShops(ownerUid, cb) {
      return streamCol<ShopDoc>(query(col('shops'), where('ownerUid', '==', ownerUid)), cb);
    },
    async setShopOnline(shopId, online) {
      await updateDoc(document('shops', shopId), { online });
    },

    // ── Notifications ────────────────────────────────────
    streamNotifications(uid, cb) {
      return streamCol<NotificationDoc>(
        query(col(`notifications/${uid}/items`), orderBy('createdAt', 'desc')),
        cb,
      );
    },
    async markNotificationRead(uid, notifId) {
      await updateDoc(document(`notifications/${uid}/items`, notifId), { read: true });
    },

    // ── Storage ──────────────────────────────────────────
    async uploadRequestPhoto(localPath) {
      const storagePath = `requests/${Date.now()}/part.jpg`;
      const r = storageChild(storageRef(), storagePath);
      await putFile(r, localPath);
      const downloadUrl = await getDownloadURL(r);
      return { downloadUrl, storagePath };
    },

    // ── Feature expansion — mock-only; not wired to the live backend ──
    getChatThread: () => { throw notLive('getChatThread'); },
    streamChatThread: () => { throw notLive('streamChatThread'); },
    startChatFromReply: () => { throw notLive('startChatFromReply'); },
    getShopThread: () => { throw notLive('getShopThread'); },
    sendChatMessage: () => { throw notLive('sendChatMessage'); },
    createListRequest: () => { throw notLive('createListRequest'); },
    submitListReply: () => { throw notLive('submitListReply'); },
    getSavedShops: () => { throw notLive('getSavedShops'); },
    isShopSaved: () => { throw notLive('isShopSaved'); },
    toggleSaveShop: () => { throw notLive('toggleSaveShop'); },
    orderAgain: () => { throw notLive('orderAgain'); },
    getWallet: () => { throw notLive('getWallet'); },
    applyCredits: () => { throw notLive('applyCredits'); },
    getReferral: () => { throw notLive('getReferral'); },
    getSubscriptions: () => { throw notLive('getSubscriptions'); },
    streamSubscriptions: () => { throw notLive('streamSubscriptions'); },
    createSubscription: () => { throw notLive('createSubscription'); },
    pauseSubscription: () => { throw notLive('pauseSubscription'); },
    resumeSubscription: () => { throw notLive('resumeSubscription'); },
    skipNextSubscription: () => { throw notLive('skipNextSubscription'); },
    cancelSubscription: () => { throw notLive('cancelSubscription'); },
    getCatalog: () => { throw notLive('getCatalog'); },
    streamCatalog: () => { throw notLive('streamCatalog'); },
    addCatalogItem: () => { throw notLive('addCatalogItem'); },
    toggleCatalogAutoReply: () => { throw notLive('toggleCatalogAutoReply'); },
    getCatalogAutoReply: () => { throw notLive('getCatalogAutoReply'); },
    setCatalogAutoReply: () => { throw notLive('setCatalogAutoReply'); },
    getShopInsights: () => { throw notLive('getShopInsights'); },
    getBoost: () => { throw notLive('getBoost'); },
    createBoost: () => { throw notLive('createBoost'); },

    qualityLabelName: label => QUALITY_NAMES[label],
  };
}
