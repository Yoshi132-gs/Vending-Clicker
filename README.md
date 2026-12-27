# 自販機クリッカー

自販機をテーマにしたクリック＆放置ゲームです。

## 実装済み

- [x] ゲーム画面を先に表示し、右上のアカウントボタンからログイン・新規登録
- [x] Firebase Authentication（メールアドレス／パスワード）
- [x] Firebase Authenticationのログイン状態復元
- [x] 未ログイン・承認待ち・拒否状態ではゲーム操作を無効化
- [x] 登録時にFirestoreへ承認待ちユーザーと管理者受信ボックス申請を作成
- [x] 管理者専用受信ボックス（未確認件数表示）
- [x] 管理者Callable Functionによる承認・拒否処理
- [x] エメラルドマウンテン（初期所持・クリック1円）
- [x] いろはす（100円で解放・クリック2円）

## Firebase設定

Firebase Web configは `src/main.js` に設定済みです。Web configのAPIキーはクライアント識別用であり、データ保護はFirestore Security Rulesと認証で行います。

### 1. Firestoreルール

Firebase ConsoleのFirestore Database > Rulesに `firestore.rules` の内容を反映してください。ルールを公開するまでは、クライアントからの読み書きが拒否される場合があります。

### 2. Cloud Functions

`functions` ディレクトリで依存関係をインストールし、Firebase CLIでFunctionsをデプロイしてください。Cloud Functionsのデプロイには、プロジェクトの課金プラン要件が適用される場合があります。

```sh
cd functions
npm install
cd ..
firebase deploy --only functions
```

### 3. 管理者権限の設定

最初の管理者アカウントをFirebase Authenticationで通常登録した後、信頼できるローカル環境でFirebase Admin SDKを使い、そのアカウントに `admin: true` のカスタムクレームを付与してください。クライアント画面やFirestoreの一般ユーザー編集だけで管理者権限を付与してはいけません。管理者のUIDを確認し、Admin SDKの安全な運用手順で設定します。サービスアカウント秘密鍵はGitHubに絶対にコミットしないでください。

### 注意

- 承認機能を有効にするには、Firestoreルールの反映、Functionsのデプロイ、管理者カスタムクレームの設定が必要です。
- キャッシュと購入状態は現在ブラウザ内だけで管理され、再読み込みで初期化されます。Firestoreへのゲームデータ保存は次の開発段階です。
- コレクション、ガチャ、放置収益、残りのドリンクは未実装です。
- 商品画像は仮の絵文字です。

## 開発環境

ビルドツールなしのHTML・CSS・JavaScript ES Modulesです。Firebase SDKはGoogleのCDNから読み込みます。
