# MilJaega — Data Model & API Contract (v1)

Stack: React Native CLI (frontend) · Firebase (Auth, Firestore, Functions, FCM, Storage) · Razorpay Route (payments/escrow/split) · React admin web.

Conventions: Firestore auto-IDs unless noted; `uid` = Auth UID. Timestamps `createdAt`/`updatedAt`. Money = integer **paise**. Functions: `onCall` (auth required), `onRequest` (webhooks), Firestore triggers. Commission = `PLATFORM_FEE_PCT` (default 6%), applied at payout, never returned to the customer app. Realtime lists (⚡) are client Firestore listeners, not API calls.

## 1. Firestore data model
users/{uid}: uid, phone, name, defaultArea, defaultGeo{lat,lng}, fcmTokens[], createdAt, updatedAt
users/{uid}/vehicles/{vehicleId}: make, model, year, label, createdAt   (My Garage)
shops/{shopId}: ownerUid, name, phone, categories[], area, geo{lat,lng}, rating, ratingCount, ordersFulfilled, avgReplyTimeMins, online, badges[]("verified"|"top_rated"|"genuine_parts"), kycStatus("pending"|"verified"|"rejected"), razorpayLinkedAccountId, bankLast4, createdAt, updatedAt
requests/{requestId}: customerUid, item, categoryId, vehicle{make,model,year}, partNo?, photoUrl?, qualityPref("genuine"|"oem"|"aftermarket"|"any"), note?, area, geo{lat,lng}, status("open"|"fulfilled"|"expired"|"cancelled"), replyCount, shopsNotified, priceBand{min,max}?, createdAt, expiresAt(createdAt+24h)
requests/{requestId}/replies/{replyId}: shopId, shopName, shopRating, shopDistanceKm, type("available"|"can_arrange"|"no"), price(paise)?, qualityLabel("genuine"|"oem"|"aftermarket"|"local")?, readyBy("today"|"2_days"|"3_4_days"|customDate)?, note?, createdAt
orders/{orderId}: requestId, replyId, customerUid, shopId, shopName, item, qualityLabel, vehicle, type("in_stock"|"arrange"), amount(paise), commissionPct, commissionAmount, shopPayout, status(see §6), escrowState("held"|"released"|"refunded"), pickupCode(4-digit, server), razorpayOrderId, razorpayPaymentId?, razorpayTransferId?, readyBy?, timeline[]{state,at,note}, createdAt, updatedAt
reviews/{reviewId}: orderId, shopId, customerUid, rating(1–5), tags[], text?, createdAt
disputes/{disputeId}: orderId, customerUid, shopId, reason, description?, status("open"|"resolved_refund"|"resolved_release"|"rejected"), createdAt, resolvedAt?
notifications/{uid}/items/{notifId}: type, title, body, data{orderId?/requestId?}, read, createdAt
categories/{categoryId}: name, active, liveAreas[]
priceBands/{key}: item, categoryId, min(paise), max(paise), updatedAt

## 2. Storage
requests/{requestId}/part.jpg · shops/{shopId}/kyc/* (private) · orders/{orderId}/warranty.jpg. All private; signed URLs from functions.

## 3. Security rules (principles)
Customer reads/writes only own users doc, vehicles, requests, orders, notifications. Shop reads requests matched to it (category+area) and its own replies/orders; writes only its own reply/order-status. Replies: customer reads all replies on their request; shop reads/writes only its own. Orders: readable by that customer and shop only. Money fields + transfers written only by functions. Admin (`admin:true` claim) reads all.

## 4. API / Cloud Functions
Auth: Firebase Phone Auth on client (India DLT/sender-ID note). createProfile onCall {name,defaultArea,defaultGeo}->{uid}. registerFcmToken onCall {token}->{ok}.
Vehicles: client Firestore CRUD (rules-guarded).
Requests: createRequest onCall {item,categoryId,vehicle,partNo?,photoUrl?,qualityPref,note?,area,geo}->{requestId,shopsNotified} (creates request, expiresAt, priceBand, matches shops category+area+geo≤3km+online, FCM). identifyPart onCall {photoUrl,vehicle?}->{suggestedItem,suggestedCategory,confidence}. ⚡replies stream (client). getPriceBand onCall {categoryId,item}->{min,max}.
Replies: ⚡incoming requests stream (shop client). submitReply onCall {requestId,type,price?,qualityLabel?,readyBy?,note?}->{replyId} (updates replyCount, notifies customer).
Orders/payment: selectReplyAndCreatePayment onCall {requestId,replyId}->{orderId,razorpayOrderId,amount,keyId} (creates order awaiting_payment + Razorpay Route order; NO fee in response). razorpayWebhook onRequest (HMAC): payment.captured -> PAID_HELD, escrowState=held, generate pickupCode, notify shop; failure -> payment_failed. confirmReceipt onCall {orderId}->{ok} (release Route transfer amount−commission to shop, COMPLETED, released). raiseDispute onCall {orderId,reason,description?}->{disputeId} (hold, DISPUTED).
Orders(shop): updateOrderStatus onCall {orderId,newStatus∈SOURCING|ARRIVED|READY}. verifyPickup onCall {orderId,code}->{ok} (match pickupCode -> COLLECTED). cancelOrder onCall {orderId,reason} (refund -> CANCELLED/refunded).
Reviews: submitReview onCall {orderId,rating,tags[],text?}->{reviewId} (recompute rating).
Shop KYC: onboardShop onCall {name,categories[],area,geo,phone}->{shopId}. startKyc onCall {shopId,pan,bank{acc,ifsc},docUrls[]} (create Razorpay Route linked account, kycStatus=pending; verify -> verified). getShopProfile onCall {shopId}->{public fields, badges, recent reviews[]}.
Admin (claim): adminMetrics ->{gmv,commissionEarned,activeRequests,replyRate,fillRate,avgReplyTimeMins,zeroReplyRequests[]}. adminManualReply (concierge). adminApproveShop, adminResolveDispute.

## 5. Payment & escrow (Razorpay Route)
Customer selects reply -> create Razorpay order (full amount) -> pays via UPI -> funds in platform Razorpay account -> webhook -> PAID_HELD, held (on-hold transfer to shop linked account) + pickupCode -> shop fulfils -> READY -> customer collects -> verifyPickup -> COLLECTED -> confirmReceipt -> transfer amount−6% to shop, COMPLETED. Cancel/dispute/not-ready-by-readyBy -> refund. Platform never holds money outside Razorpay; shops need a verified linked account (KYC+bank) to receive transfers.

## 6. Order state machine
in_stock: AWAITING_PAYMENT→PAID_HELD→READY→COLLECTED→COMPLETED
arrange: AWAITING_PAYMENT→PAID_HELD→SOURCING→ARRIVED→READY→COLLECTED→COMPLETED
branches: PAYMENT_FAILED · CANCELLED→refund · DISPUTED→resolve · auto REFUNDED if not READY by readyBy.

## 7. Notifications (FCM)
request created→matched shops · reply→customer · payment held→shop · READY→customer · sourcing/arrived→customer · completed→shop · refund→customer.

## 8. Defaults
Commission 6% (`PLATFORM_FEE_PCT`). Request expiry 24h. Match radius ~3km + same area. Pickup only (MVP). OTP via Firebase Phone Auth (India DLT before launch). Money releases only after customer confirmReceipt.
