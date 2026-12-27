const { onCall, HttpsError } = require("firebase-functions/v2/https");
const admin = require("firebase-admin");

admin.initializeApp();

exports.moderateSignup = onCall(async (request) => {
  if (!request.auth || request.auth.token.admin !== true) {
    throw new HttpsError("permission-denied", "管理者のみ実行できます。");
  }
  const uid = request.data && request.data.uid;
  const approve = request.data && request.data.approve;
  if (typeof uid !== "string" || !uid || typeof approve !== "boolean") {
    throw new HttpsError("invalid-argument", "申請IDまたは操作内容が不正です。");
  }
  const db = admin.firestore();
  const userRef = db.collection("users").doc(uid);
  const inboxRef = db.collection("adminInbox").doc(uid);
  await db.runTransaction(async (tx) => {
    const [userSnap, inboxSnap] = await Promise.all([tx.get(userRef), tx.get(inboxRef)]);
    if (!userSnap.exists || !inboxSnap.exists) throw new HttpsError("not-found", "申請が見つかりません。");
    if (userSnap.data().status !== "pending") throw new HttpsError("failed-precondition", "この申請は処理済みです。");
    tx.update(userRef, { status: approve ? "approved" : "rejected", reviewedAt: admin.firestore.FieldValue.serverTimestamp() });
    tx.update(inboxRef, { status: approve ? "approved" : "rejected", reviewedAt: admin.firestore.FieldValue.serverTimestamp() });
  });
  return { success: true };
});
