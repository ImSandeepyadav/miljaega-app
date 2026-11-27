/**
 * Navigation param lists. Screen codes (A0–A17, B1–B9) map to contract §8.
 */
import type { NavigatorScreenParams } from '@react-navigation/native';

export type AuthStackParamList = {
  Onboarding: undefined; // A0
  EnterPhone: undefined; // A1
  VerifyOtp: { verificationId: string; phone: string }; // A1b
  CreateProfile: { uid: string }; // first-login profile (createProfile)
};

export type CustomerTabsParamList = {
  Home: undefined; // A2
  Orders: undefined; // A11
  Notifications: undefined; // A14
  Profile: undefined; // A13
};

export type CustomerStackParamList = {
  Tabs: NavigatorScreenParams<CustomerTabsParamList>;
  CreateRequest: { reorderFromOrderId?: string; item?: string; categoryId?: string } | undefined; // A3
  Searching: { requestId: string }; // A4
  Compare: { requestId: string }; // A5
  ShopProfile: { shopId: string }; // A6 / A15
  Pay: { requestId: string; replyId: string }; // A7 / A7b
  Tracking: { orderId: string }; // A8 / A8b / A8c
  PickupCode: { orderId: string }; // A9
  ConfirmRate: { orderId: string }; // A10
  OrderDetail: { orderId: string }; // A12
  RefundStatus: { orderId: string }; // A16
  Invoice: { orderId: string }; // A17
  // ── Feature expansion (customer) ──
  ChatWithShop: { threadId?: string; replyId?: string }; // A18
  CompareListQuotes: { requestId: string }; // A5b
  SavedShops: undefined; // A19
  OrderAgain: { shopId: string }; // A19b
  CancelOrder: { orderId: string }; // A20
  ReportIssue: { orderId: string }; // A21
  Wallet: undefined; // A22
  ReferEarn: undefined; // A23
  SetupSubscription: { shopId?: string; shopName?: string; item?: string; orderId?: string } | undefined; // A24
  MySubscriptions: undefined; // A24b
  DesignGallery: undefined; // dev — Part-1 design system catalog
};

export type ShopTabsParamList = {
  Incoming: undefined; // B2
  MyReplies: undefined; // B4
  Active: undefined; // B5
  Earnings: undefined; // B8
  Settings: undefined; // B9
};

export type ShopStackParamList = {
  Tabs: NavigatorScreenParams<ShopTabsParamList>;
  Register: undefined; // B1
  Reply: { requestId: string }; // B3
  OrderControl: { orderId: string }; // B6
  VerifyPickup: { orderId: string }; // B7
  // ── Feature expansion (shop) ──
  MyCatalog: undefined; // B10
  AddCatalogItem: undefined; // B11
  ReplyListQuote: { requestId: string }; // B3b
  ShopInsights: undefined; // B12
  ChatWithCustomer: { threadId?: string; shopId?: string }; // B13
  BoostPromote: undefined; // B14
};

export type RootStackParamList = {
  Auth: NavigatorScreenParams<AuthStackParamList>;
  Customer: NavigatorScreenParams<CustomerStackParamList>;
  Shop: NavigatorScreenParams<ShopStackParamList>;
};
