const admin = require("firebase-admin");

const rawUsername = process.argv[2] || "yoshi132";
const username = rawUsername.trim().replace(/^@/, "").toLowerCase();
if (!/^[a-z0-9_]{3,20}$/.test(username)) {
  console.error("ユーザー名は半角英数字と _ の3〜20文字で指定してください。");
  process.exit(1);
}

const authEmail = username + "@vendingmachine-sc.firebaseapp.com";
admin.initializeApp({ credential: admin.credential.applicationDefault() });

(async () => {
  const auth = admin.auth();
  const db = admin.firestore();
  const user = await auth.getUserByEmail(authEmail);

  // 初回管理者専用：別の管理者が既に存在する場合は誤設定を防ぐため停止する。
  let nextPageToken;
  do {
    const page = await auth.listUsers(1000, nextPageToken);
    const otherAdmin = page.users.find(
      (candidate) => candidate.customClaims?.admin === true && candidate.uid !== user.uid
    );
    if (otherAdmin) {
      throw new Error("別の管理者が既に設定されています。既存管理者に確認してください。");
    }
    nextPageToken = page.pageToken;
  } while (nextPageToken);

  await auth.setCustomUserClaims(user.uid, {
    ...(user.customClaims || {}),
    admin: true
  });

  const batch = db.batch();
  const userRef = db.collection("users").doc(user.uid);
  const inboxRef = db.collection("adminInbox").doc(user.uid);
  batch.set(userRef, {
    username,
    status: "approved",
    updatedAt: admin.firestore.FieldValue.serverTimestamp()
  }, { merge: true });
  batch.set(inboxRef, {
    userId: user.uid,
    username,
    status: "approved",
    reviewedAt: admin.firestore.FieldValue.serverTimestamp()
  }, { merge: true });
  await batch.commit();

  console.log("初回管理者の設定が完了しました: @" + username);
  console.log("ゲームで一度ログアウトし、再ログインしてください。");
})().catch((error) => {
  console.error("管理者設定に失敗しました:", error.message || error);
  process.exitCode = 1;
});
