import { initializeApp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js";
import { getAuth, onAuthStateChanged, createUserWithEmailAndPassword, signInWithEmailAndPassword, signOut } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";
import { getFirestore, doc, getDoc, setDoc, collection, query, where, onSnapshot, serverTimestamp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";
import { getFunctions, httpsCallable } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-functions.js";

const firebaseConfig = {
  apiKey: "AIzaSyAWu0XLFx6WPBMypys7KyBKHv9N3c0rX4c",
  authDomain: "vendingmachine-sc.firebaseapp.com",
  projectId: "vendingmachine-sc",
  storageBucket: "vendingmachine-sc.firebasestorage.app",
  messagingSenderId: "832191305961",
  appId: "1:832191305961:web:a7ec2d0e4b09f079bc7878",
  measurementId: "G-1E6G81SKNZ"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
const functions = getFunctions(app);
const $ = (id) => document.getElementById(id);
const state = { user:null, profile:null, admin:false, cash:0, gold:0, ownedDrinks:["emerald"], currentDrink:"emerald", inbox:[], stopInbox:null, busy:false, screen:"game" };
// 一時設定：登録後の管理者承認を省略する。承認制に戻すときは false にする。
const TEMP_SKIP_APPROVAL = true;

// Firebase Authentication requires an email-shaped identifier. This internal
// address is only an authentication key; users do not need a real email.
const USER_LOGIN_DOMAIN = "vendingmachine-sc.firebaseapp.com";
function usernameToAuthEmail(value){
  const username=value.trim().replace(/^@/,"").toLowerCase();
  if(!/^[a-z0-9_]{3,20}$/.test(username)) throw new Error("auth/invalid-username");
  return {username, email:`${username}@${USER_LOGIN_DOMAIN}`};
}
function loginIdentifier(value){
  const input=value.trim();
  if(/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input)) return {username:null,email:input};
  return usernameToAuthEmail(input);
}
async function ensureSignupRecords(user, usernameHint=null){
  const userRef=doc(db,"users",user.uid);
  let signupStep="usersの読み取り";
  try{
    const profileSnap=await getDoc(userRef);
    const username=usernameHint||profileSnap.data()?.username||user.email?.split("@")[0]||"user";
    if(!profileSnap.exists()){
      signupStep="usersへの保存";
      await setDoc(userRef,{username,status:TEMP_SKIP_APPROVAL?"approved":"pending",createdAt:serverTimestamp()});
    }
  }catch(error){
    error.signupStep=signupStep;
    throw error;
  }
}

const drinks = {
  emerald:{name:"エメラルドマウンテン",icon:"☕",income:1,price:0},
  water:{name:"いろはす",icon:"💧",income:2,price:100},
  aquarius:{name:"アクエリアス",icon:"💧",income:null,price:null},
  ooi_ocha:{name:"おーいお茶",icon:"🍵",income:null,price:null},
  mitsuyacider:{name:"三ツ矢サイダー",icon:"🥤",income:null,price:null},
  fruit_au_lait:{name:"フルーツオレ",icon:"🥛",income:null,price:null},
  oronamin_c:{name:"オロナミンC",icon:"🧃",income:null,price:null},
  cocoa:{name:"ココア",icon:"☕",income:null,price:null},
  kochacaden:{name:"紅茶花伝",icon:"🫖",income:null,price:null},
  golden_drip:{name:"ゴールデンドリップ",icon:"☕",income:null,price:null},
  cc_lemon:{name:"CCレモン",icon:"🍋",income:null,price:null},
  calpis_water:{name:"カルピスウォーター",icon:"🥛",income:null,price:null},
  jelly_grape:{name:"ゼリースパークリンググレープ",icon:"🍇",income:null,price:null},
  cafe_au_lait:{name:"カフェオレ",icon:"☕",income:null,price:null},
  gogo_milk_tea:{name:"午後の紅茶（ミルクティー）",icon:"🫖",income:null,price:null},
  cola:{name:"コーラ",icon:"🥤",income:null,price:null},
  fanta_orange:{name:"ファンタ オレンジ",icon:"🍊",income:null,price:null},
  monster:{name:"モンスター",icon:"⚡",income:null,price:null},
  corn_soup:{name:"コーンスープ",icon:"🌽",income:null,price:null},
  drinkable_tiramisu:{name:"飲めるティラミス（DyDo）",icon:"🍮",income:null,price:null}
};

// コレクション画面の表示用枠組み。設計図・解放・強化などの処理は未実装。
const collectionRarities = [
  ...Array(6).fill("コモン"),
  ...Array(5).fill("アンコモン"),
  ...Array(4).fill("レア"),
  ...Array(3).fill("エピック"),
  ...Array(2).fill("レジェンド")
];
function renderCollection(){
  const list=$("collection-list");
  if(!list)return;
  const keyword=($("collection-search")?.value||"").trim().toLocaleLowerCase("ja");
  const entries=Object.entries(drinks).filter(([,drink])=>drink.name.toLocaleLowerCase("ja").includes(keyword));
  list.innerHTML=entries.map(([id,drink])=>{
    const rarity=collectionRarities[Object.keys(drinks).indexOf(id)];
    const rarityClass=rarity.toLowerCase();
    return `<button class="collection-card" type="button" data-collection-id="${id}" aria-label="${drink.name}の詳細を表示">
      <div class="collection-card-top">
        <span class="collection-card-icon" aria-hidden="true">${drink.icon}</span>
        <span class="rarity-label rarity-${rarityClass}">${rarity}</span>
      </div>
      <strong class="collection-card-name">${drink.name}</strong>
      <span class="collection-card-status">未解放</span>
      <span class="collection-card-detail">設計図：-- 枚</span>
      <span class="collection-card-detail">ステージ：-- / 5</span>
      <span class="collection-card-ability">特殊能力：未設定</span>
    </button>`;
  }).join("");
  $("collection-search-empty").hidden=entries.length!==0;
}
function showCollectionDetail(id){
  const drink=drinks[id];if(!drink)return;
  const index=Object.keys(drinks).indexOf(id),rarity=collectionRarities[index];
  $("collection-detail-title").textContent=drink.name;
  $("collection-detail-content").innerHTML=`<div class="collection-detail-summary"><span class="collection-card-icon" aria-hidden="true">${drink.icon}</span><span class="rarity-label rarity-${rarity.toLowerCase()}">${rarity}</span></div><p class="account-detail">コレクションの詳細情報</p><div class="collection-detail-fields"><p><span>解放状態</span><strong>未解放</strong></p><p><span>設計図</span><strong>-- 枚</strong></p><p><span>ステージ</span><strong>-- / 5</strong></p><p><span>特殊能力</span><strong>未設定</strong></p></div>`;
  $("collection-detail-dialog").showModal();
}

function toast(message){const el=$("toast");el.textContent=message;el.classList.add("show");setTimeout(()=>el.classList.remove("show"),2600);}
function setControlsEnabled(enabled){$("click-drink").disabled=!enabled;}
function renderDrinkShop(){
  const list=$("drink-list");
  list.innerHTML=Object.entries(drinks).map(([id,drink])=>{
    const owned=state.ownedDrinks.includes(id);
    const active=state.currentDrink===id;
    const detail=drink.income===null?"クリック収益：未設定":`クリック収益 +${drink.income}円 / 回`;
    const price=drink.price===null?"価格未設定":drink.price===0?"初期ドリンク":`解放価格：${drink.price.toLocaleString("ja-JP")}円`;
    const label=active?"使用中":owned?"使用する":drink.price===null?"価格未設定":`${drink.price.toLocaleString("ja-JP")}円で解放`;
    const disabled=!state.user||state.profile?.status!=="approved"||(!owned&&drink.price===null)||active;
    return `<div class="drink-card">
      <div class="drink-card-icon">${drink.icon}</div>
      <div class="drink-card-copy"><strong>${drink.name}</strong><span>${detail}</span><small>${price}</small></div>
      <button class="button ${owned?"button-light":"button-primary"}" type="button" data-drink-id="${id}" ${disabled?"disabled":""}>${label}</button>
    </div>`;
  }).join("");
}
function render(){
  const drink=drinks[state.currentDrink];
  $("cash-display").textContent="$"+state.cash.toLocaleString("en-US");
  $("gold-display").textContent="G "+state.gold.toLocaleString("en-US");
  $("game-view").hidden=state.screen!=="game";
  $("shop-panel").hidden=state.screen!=="drinks";
  $("collection-panel").hidden=state.screen!=="collection";
  $("workshop-panel").hidden=state.screen!=="workshop";
  $("home-nav")?.setAttribute("aria-pressed",String(state.screen==="game"));
  $("drinks-nav")?.setAttribute("aria-pressed",String(state.screen==="drinks"));
  $("collection-nav")?.setAttribute("aria-pressed",String(state.screen==="collection"));
  $("workshop-nav")?.setAttribute("aria-pressed",String(state.screen==="workshop"));
  $("drink-name").textContent=drink.name;$("drink-art").textContent=drink.icon;
  $("click-drink").querySelector("small").textContent="+"+drink.income+"円";
  $("account-state").textContent=state.user?(state.admin?"管理者":state.profile?.status==="approved"?"ログイン中":state.profile?.status==="rejected"?"利用不可":"承認待ち"):"未ログイン";
  const playable=!!state.user&&state.profile?.status==="approved";
  setControlsEnabled(playable);
  $("game-lock-message").textContent=!state.user?"ログインするとゲームを遊べます。":state.profile?.status==="pending"?"管理者の承認待ちです。承認されるまでゲームは利用できません。":state.profile?.status==="rejected"?"アカウントは承認されませんでした。管理者に確認してください。":playable?"":"アカウント状態を確認しています…";
  renderDrinkShop();
  renderCollection();
}
function showAuthForm(mode="login"){
  const isRegister=mode==="register";
  $("account-content").innerHTML=`
    <div class="auth-tabs" role="tablist" aria-label="アカウント操作">
      <button id="login-tab" class="auth-tab ${isRegister?"":"active"}" type="button" role="tab" aria-selected="${!isRegister}">ログイン</button>
      <button id="register-tab" class="auth-tab ${isRegister?"active":""}" type="button" role="tab" aria-selected="${isRegister}">新規登録</button>
    </div>
    <form id="auth-form" class="auth-form">
      <p class="account-detail">${isRegister?"アカウントを作成すると、すぐにゲームを利用できます。":"ログインすると、承認済みのアカウントでゲームを遊べます。"}</p>
      <label>ユーザー名<input id="auth-email" type="text" autocomplete="username" value="@" placeholder="ユーザー名を入力" required maxlength="254"></label>
      <label>パスワード<input id="auth-password" type="password" autocomplete="${isRegister?"new-password":"current-password"}" minlength="6" required></label>
      <div class="auth-actions">
        <button class="button button-primary auth-submit" type="submit">${isRegister?"登録して申請":"ログイン"}</button>
      </div>
      <p class="auth-note">ユーザー名は半角英数字と _ の3〜20文字です。パスワードは6文字以上にしてください。誰にも教えないでください。</p>
    </form>`;
  $("login-tab").addEventListener("click",()=>{if(isRegister)showAuthForm("login");});
  $("register-tab").addEventListener("click",()=>{if(!isRegister)showAuthForm("register");});
  $("auth-form").addEventListener("submit",async(e)=>{
    e.preventDefault();if(state.busy)return;state.busy=true;
    const identifier=$("auth-email").value.trim(),password=$("auth-password").value;
    const submit=e.currentTarget.querySelector('[type="submit"]');submit.disabled=true;
    try{
      if(isRegister){
        const account=usernameToAuthEmail(identifier);
        const credential=await createUserWithEmailAndPassword(auth,account.email,password);
        await ensureSignupRecords(credential.user,account.username);
        toast(TEMP_SKIP_APPROVAL?"登録しました。すぐにゲームを利用できます。":"登録申請を送信しました。管理者の承認をお待ちください。");
      }else{
        const login=loginIdentifier(identifier);
        const credential=await signInWithEmailAndPassword(auth,login.email,password);
        if(credential.user.email?.endsWith("@"+USER_LOGIN_DOMAIN)){
          await ensureSignupRecords(credential.user,login.username);
        }
        toast("ログインしました。");
      }
      $("account-dialog").close();
    }catch(error){$("auth-error")?.remove();const p=document.createElement("p");p.id="auth-error";p.className="auth-note";p.textContent=authError(error);$("auth-form").append(p);}
    finally{state.busy=false;if(submit.isConnected)submit.disabled=false;}
  });
}
function authError(error){
  if(error.message==="auth/invalid-username") return "ユーザー名は半角英数字と _ の3〜20文字にしてください。先頭の @ は付けても付けなくても構いません。";
  const map={
    "auth/email-already-in-use":"このユーザー名の認証アカウントは既に存在します。以前の登録で申請保存だけ失敗した可能性があります。同じユーザー名とパスワードでログインしてください。",
    "auth/invalid-email":"ユーザー名を確認してください。",
    "auth/weak-password":"パスワードは6文字以上にしてください。",
    "auth/invalid-credential":"ユーザー名またはパスワードが違います。",
    "auth/network-request-failed":"通信に失敗しました。接続を確認してください。",
    "auth/api-key-not-valid":"Firebase Authenticationに設定しているAPIキーが無効です。Firebase Consoleのプロジェクト設定で、このWebアプリのapiKeyをコピーし、src/main.jsのfirebaseConfig.apiKeyと完全に一致させてください。Google CloudのAPIキー制限でIdentity Toolkit APIがブロックされていないかも確認してください。",
    "permission-denied":"Firestoreの権限エラーです。",
    "firestore/permission-denied":"Firestoreの権限エラーです。"
  };
  const detail=error.signupStep?"\n失敗した段階："+error.signupStep:"";
  const reason=map[error.code]||"処理に失敗しました（"+(error.code||error.message||"原因不明")+"）。Firebaseの設定とFirestoreルールを確認してください。";
  return reason+detail+"\nエラーコード："+(error.code||"不明");
}
async function showAccount(){
  if(!state.user){showAuthForm("login");$("account-dialog").showModal();return;}
  const status=state.admin?"管理者":state.profile?.status==="approved"?"利用可能":state.profile?.status==="rejected"?"承認拒否":"承認待ち";
  $("account-content").innerHTML=`<p class="account-detail">ログイン中：<strong>${escapeHtml(state.profile?.username ? "@"+state.profile.username : state.user.email||"")}</strong><br>アカウント状態：<strong>${status}</strong></p><button id="logout-button" class="button button-light" type="button">ログアウト</button>${state.admin?'<section class="admin-inbox"><div class="inbox-title"><strong>受信ボックス</strong><span id="inbox-count" class="account-state"></span></div><div id="inbox-list">読み込み中…</div></section>':""}`;
  $("logout-button").addEventListener("click",async()=>{await signOut(auth);$("account-dialog").close();toast("ログアウトしました。");});
  if(state.admin)renderInbox();
  $("account-dialog").showModal();
}
function escapeHtml(value){return String(value).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
function renderInbox(){
  const list=$("inbox-list");if(!list)return;
  const pending=state.inbox.filter(x=>x.status==="unread"||x.status==="pending");
  const count=$("inbox-count");if(count)count.textContent=pending.length?pending.length+"件未確認":"未確認なし";
  list.innerHTML=pending.length?pending.map(item=>`<div class="request-row"><strong>${escapeHtml(item.username ? "@"+item.username : "ユーザー名不明")}</strong><p>登録申請 · UID: ${escapeHtml(item.userId)}</p><div class="request-actions"><button class="button-primary" data-uid="${escapeHtml(item.userId)}" data-approve="true">承認</button><button class="button-danger" data-uid="${escapeHtml(item.userId)}" data-approve="false">拒否</button></div></div>`).join():"<p class='account-detail'>新しい申請はありません。</p>";
  list.querySelectorAll("button[data-uid]").forEach(button=>button.addEventListener("click",async()=>{
    button.disabled=true;
    try{const moderate=httpsCallable(functions,"moderateSignup");await moderate({uid:button.dataset.uid,approve:button.dataset.approve==="true"});toast("申請を更新しました。");}
    catch(e){toast("承認処理に失敗しました。管理者権限とFunctionsの設定を確認してください。");button.disabled=false;}
  }));
}
function watchInbox(){
  if(state.stopInbox){state.stopInbox();state.stopInbox=null;}
  if(!state.admin)return;
  const q=query(collection(db,"adminInbox"),where("status","in",["unread","pending"]));
  state.stopInbox=onSnapshot(q,snapshot=>{state.inbox=snapshot.docs.map(d=>d.data());renderInbox();$("account-button").classList.toggle("has-notice",state.inbox.length>0);},()=>toast("受信ボックスを読み込めません。"));
}
onAuthStateChanged(auth,async(user)=>{
  state.user=user;state.profile=null;state.admin=false;state.cash=0;state.ownedDrinks=["emerald"];state.currentDrink="emerald";watchInbox();render();
  if(!user){$("account-button").classList.remove("has-notice");return;}
  try{
    const token=await user.getIdTokenResult(true);state.admin=token.claims.admin===true;
    const snap=await getDoc(doc(db,"users",user.uid));
    if(snap.exists())state.profile=snap.data();
    else if(!state.admin){state.profile={status:TEMP_SKIP_APPROVAL?"approved":"pending"};}
    if(TEMP_SKIP_APPROVAL&&state.profile?.status==="pending")state.profile={...state.profile,status:"approved"};
    if(state.admin&&(!state.profile||state.profile.status!=="approved"))state.profile={...(state.profile||{}),status:"approved"};
    render();watchInbox();
  }catch(error){console.error(error);state.profile={status:"pending"};render();toast("アカウント情報を確認できません。Firestoreルールを確認してください。");}
});
$("account-button").addEventListener("click",showAccount);
$("click-drink").addEventListener("click",()=>{
  if(!state.user||state.profile?.status!=="approved")return;
  state.cash+=drinks[state.currentDrink].income;render();
});
$("drink-list").addEventListener("click",(event)=>{
  const button=event.target.closest("button[data-drink-id]");
  if(!button||!state.user||state.profile?.status!=="approved")return;
  const id=button.dataset.drinkId;
  const drink=drinks[id];
  if(!drink)return;
  if(state.ownedDrinks.includes(id)){
    state.currentDrink=id;
    $("shop-message").textContent=drink.name+"に切り替えました。";
    render();
    return;
  }
  if(drink.price===null)return;
  if(state.cash<drink.price){
    $("shop-message").textContent="キャッシュが足りません。ドリンクをクリックして貯めましょう。";
    return;
  }
  state.cash-=drink.price;
  state.ownedDrinks.push(id);
  state.currentDrink=id;
  $("shop-message").textContent=drink.name+"を解放しました！";
  render();
});
const homeNav=$("home-nav");
const drinksNav=$("drinks-nav");
const collectionNav=$("collection-nav");
const workshopNav=$("workshop-nav");
homeNav?.addEventListener("click",()=>{state.screen="game";render();});
drinksNav?.addEventListener("click",()=>{state.screen="drinks";render();});
collectionNav?.addEventListener("click",()=>{state.screen="collection";render();});
workshopNav?.addEventListener("click",()=>{state.screen="workshop";render();});
$("collection-search")?.addEventListener("input",renderCollection);
$("collection-list")?.addEventListener("click",(event)=>{const card=event.target.closest("button[data-collection-id]");if(card)showCollectionDetail(card.dataset.collectionId);});
$("gacha-button")?.addEventListener("click",()=>toast("ガチャ機能は今後実装予定です。"));
render();
window.__vendingFirebaseReady = true;
