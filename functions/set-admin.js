const admin = require("firebase-admin");

const uid = process.argv[2];
if (!uid) {
  console.error("使い方: node set-admin.js <Firebase AuthenticationのUID>");
  process.exit(1);
}

admin.initializeApp({ credential: admin.credential.applicationDefault() });

(async () => {
  const user = await admin.auth().getUser(uid);
  await admin.auth().setCustomUserClaims(uid, {
    ...(user.customClaims || {}),
    admin: true
  });
  console.log(`管理者権限を設定しました: ${uid}`);
  console.log("対象ユーザーは一度ログアウトして再ログインしてください。");
  process.exit(0);
})().catch((error) => {
  console.error(error);
  process.exit(1);
});
