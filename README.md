# 自販機クリッカー

自販機をテーマにしたクリック＆放置ゲームです。

## 企画・引き継ぎ資料

ゲームの企画、決定済み仕様、未決定事項、現在の実装状況、次のチャットへの引き継ぎ方針は [PROJECT_DESIGN.md](PROJECT_DESIGN.md) を参照してください。

## 実装済み

- [x] ゲーム画面を先に表示し、右上のアカウントボタンからログイン・新規登録
- [x] Firebase Authentication（メールアドレス／パスワード）
- [x] Firebase Authenticationのログイン状態復元
- [x] 未ログイン・承認待ち・拒否状態ではゲーム操作を無効化
- [x] 登録時にFirestoreへ承認待ちユーザーと管理者受信ボックス申請を作成
- [x] 管理者専用受信ボックス（未確認申請の通知バッジ）
- [x] 管理者Callable Functionによる承認・拒否処理
- [x] エメラルドマウンテン（初期所持・クリック1円）
- [x] いろはす（100円で解放・クリック2円）

## Firebaseの初期設定

Firebase Web configは `src/main.js` に設定済みです。Web configのAPIキーはクライアント識別用であり、データ保護は認証とFirestore Security Rulesで行います。

### 1. Firebase CLI

ローカルPCにNode.jsとFirebase CLIを用意し、対象のFirebaseプロジェクトにログインしてください。

```sh
firebase login
firebase use vending-machine-sc
```

### 2. FirestoreルールとCloud Functionsのデプロイ

```sh
cd functions
npm install
cd ..
firebase deploy --only firestore:rules,functions
```

Cloud Functionsのデプロイには、Firebaseプロジェクトで課金プラン（Blaze）が必要になる場合があります。デプロイ前にFirebaseの料金・無料枠・予算通知を確認してください。

### 3. 管理者権限の設定

1. Firebase Authenticationで管理者アカウントを通常の新規登録として作成します。
2. Firebase ConsoleのAuthenticationから、そのアカウントのUIDを確認します。
3. Firebase Admin SDKを実行できる信頼できるローカル環境でサービスアカウント認証を設定します。秘密鍵ファイルはこのリポジトリの外に保存してください。
4. 次のコマンドで管理者カスタムクレームを設定します。

```sh
cd functions
GOOGLE_APPLICATION_CREDENTIALS="/ローカルに保存した鍵ファイルのパス" node set-admin.js "対象ユーザーのUID"
```

5. 管理者アカウントで一度ログアウトし、再ログインします。

管理者権限は `admin: true` のカスタムクレームで判定します。クライアント画面や一般ユーザー向けのFirestore書き込みから管理者権限を付与することはできません。サービスアカウント秘密鍵はGitHubに絶対にコミットしないでください。

## 現在の制限・次の開発

- キャッシュと購入状態は現在ブラウザ内だけで管理され、再読み込みで初期化されます。Firestoreへのゲームデータ保存・端末間同期は次の段階です。
- コレクション、ガチャ、放置収益、残りのドリンクは未実装です。
- 商品画像は仮の絵文字です。
- 承認フローを利用するには、FirestoreルールとFunctionsのデプロイ、および管理者カスタムクレームの設定が必要です。

## 開発環境

ビルドツールなしのHTML・CSS・JavaScript ES Modulesです。Firebase SDKはGoogleのCDNから読み込みます。
