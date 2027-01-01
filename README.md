# 自販機クリッカー

現在のバージョン：**v1.0.12**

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
- [x] コレクション画面の表示枠組み（20種類・レアリティ表示。ゲーム機能は未実装）
- [x] 下部ナビゲーション（ホーム・ドリンク・ワークショップ・コレクションの4画面切り替え、画面下部に固定）
- [x] コレクション一覧の名前検索と詳細ダイアログ（詳細値は仮表示）
- [x] ワークショップ画面とガチャボタン（ガチャ機能自体は未実装）

## Firebaseの初期設定

Firebase Web configは `src/main.js` に設定済みです。Web configのAPIキーはクライアント識別用であり、データ保護は認証とFirestore Security Rulesで行います。

### 1. Firebase CLI

ローカルPCにNode.jsとFirebase CLIを用意し、対象のFirebaseプロジェクトにログインしてください。

```sh
firebase login
firebase use vendingmachine-sc
```

### 2. FirestoreルールとCloud Functionsのデプロイ

```sh
cd functions
npm install
cd ..
firebase deploy --only firestore:rules,functions
```

Cloud Functionsのデプロイには、Firebaseプロジェクトで課金プラン（Blaze）が必要になる場合があります。デプロイ前にFirebaseの料金・無料枠・予算通知を確認してください。

### 3. 初回管理者（@yoshi132）の設定

初回管理者の設定は、ブラウザから実行せず、信頼できるローカル環境でFirebase Admin SDKを使って行います。

1. Firebase ConsoleのAuthenticationで、`@yoshi132` のアカウントが存在することを確認します。まだ作成していない場合は、ゲームから通常の新規登録を行います。
2. Firebase Consoleのプロジェクトが `vendingmachine-sc` であることを確認します。
3. サービスアカウント認証をローカル環境に設定します。秘密鍵ファイルはリポジトリの外に保存し、GitHubへアップロードしないでください。
4. 次のコマンドを実行します（既定で `yoshi132` を対象にします）。

```sh
cd functions
npm install
GOOGLE_APPLICATION_CREDENTIALS="/ローカルに保存した鍵ファイルのパス" node set-admin.js yoshi132
```

5. スクリプトが対象ユーザーを確認し、管理者カスタムクレーム `admin: true` を設定します。同時にFirestoreのユーザー状態を `approved` にし、本人の申請レコードも処理済みにします。
6. ゲームで一度ログアウトし、再ログインします。アカウント画面に「管理者」と表示されれば設定完了です。

このスクリプトは、別の管理者が既に存在する場合は停止します。管理者権限はサーバー側のカスタムクレームで判定し、ブラウザから自分で付与することはできません。サービスアカウント秘密鍵はGitHubに絶対にコミットしないでください。

## 現在の制限・次の開発

- キャッシュと購入状態は現在ブラウザ内だけで管理され、再読み込みで初期化されます。Firestoreへのゲームデータ保存・端末間同期は次の段階です。
- コレクションは一覧・名前検索・詳細表示の枠組みを実装済みです。設計図、解放、ステージアップ、特殊能力は未実装です。ワークショップ画面にはガチャボタンのみ配置し、ガチャ機能自体は未実装です。
- ガチャ、放置収益、残りのドリンクの購入機能は未実装です。
- 商品画像は仮の絵文字です。
- 承認フローを利用するには、FirestoreルールとFunctionsのデプロイ、および管理者カスタムクレームの設定が必要です。

## 開発環境

ビルドツールなしのHTML・CSS・JavaScript ES Modulesです。Firebase SDKはGoogleのCDNから読み込みます。
