// NEXA native bridge.
// The app (app/index.html) is the same page as the claude.ai artifact. There it talks to
// window.claude (db, user, sample). In the iOS/Android build this file provides the same
// window.claude surface on top of Firebase: Google/Apple sign-in, Firestore sync and Juno
// through the askJuno Cloud Function. The app itself does not need to know where it runs.
import { Capacitor } from '@capacitor/core';
import { FirebaseAuthentication } from '@capacitor-firebase/authentication';
import { initializeApp } from 'firebase/app';
import {
  initializeAuth, indexedDBLocalPersistence, browserLocalPersistence, onAuthStateChanged,
  signInWithCredential, signInWithPopup, signOut, GoogleAuthProvider, OAuthProvider,
} from 'firebase/auth';
import { initializeFirestore, persistentLocalCache, collection, doc, getDocs, setDoc, deleteDoc } from 'firebase/firestore';
import { getFunctions, httpsCallable } from 'firebase/functions';
import { firebaseConfig, functionsRegion } from './firebase-config.js';

const native = Capacitor.isNativePlatform();
const app = initializeApp(firebaseConfig);
const auth = initializeAuth(app, { persistence: native ? indexedDBLocalPersistence : browserLocalPersistence });
const fs = initializeFirestore(app, { localCache: persistentLocalCache() });
const askJuno = httpsCallable(getFunctions(app, functionsRegion), 'askJuno', { timeout: 120000 });

const zh = () => { try { return localStorage.getItem('nexa.lang') === 'zh'; } catch { return false; } };
const W = {
  en: { tag: 'Two lights, one sky.', sub: 'Sign in to keep your story safe on every device.', apple: 'Continue with Apple', google: 'Continue with Google', fine: 'We only use your account to save your data. Juno is an AI.', fail: 'Sign-in didn\'t finish. Please try again.', lang: '中文' },
  zh: { tag: '两颗光，一片天。', sub: '登录后，故事会安全保存在你的每台设备上。', apple: '通过 Apple 继续', google: '通过 Google 继续', fine: '账号只用来保存你的数据。Juno 是 AI。', fail: '登录没有完成，请再试一次。', lang: 'English' },
};
const w = k => W[zh() ? 'zh' : 'en'][k];

let user = null;
const lang0 = zh();
let ready;
const signedIn = new Promise(r => { ready = r; });

async function google() {
  if (!native) return signInWithPopup(auth, new GoogleAuthProvider());
  const res = await FirebaseAuthentication.signInWithGoogle();
  return signInWithCredential(auth, GoogleAuthProvider.credential(res.credential?.idToken));
}
async function apple() {
  if (!native) return signInWithPopup(auth, new OAuthProvider('apple.com'));
  const res = await FirebaseAuthentication.signInWithApple();
  const cred = new OAuthProvider('apple.com').credential({ idToken: res.credential?.idToken, rawNonce: res.credential?.nonce });
  return signInWithCredential(auth, cred);
}

function gate() {
  if (document.getElementById('nxLogin')) return;
  const el = document.createElement('div');
  el.id = 'nxLogin';
  el.innerHTML = `
  <style>
  #nxLogin{position:fixed;inset:0;z-index:50;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;padding:0 28px calc(40px + env(safe-area-inset-bottom,0px));background:linear-gradient(180deg,#28346e,#7c6aa8 45%,#c88caa 70%,#f0b896);color:#fffaf2;text-align:center;font-family:Nunito,"PingFang SC",system-ui,sans-serif}
  #nxLogin .orbs{position:absolute;top:22%;left:50%;transform:translateX(-50%);width:200px;height:110px}
  #nxLogin .orbs i{position:absolute;top:10px;width:86px;height:86px;border-radius:50%;animation:nxf 6s ease-in-out infinite}
  #nxLogin .orbs i:first-child{left:4px;background:radial-gradient(circle at 35% 30%,#fff,#ffe7b0 65%);box-shadow:0 0 40px #ffe7b0}
  #nxLogin .orbs i:last-child{right:4px;background:radial-gradient(circle at 35% 30%,#fff,#bfe0ff 65%);box-shadow:0 0 40px #bfe0ff;animation-delay:-3s}
  @keyframes nxf{50%{transform:translateY(-8px)}}
  #nxLogin h1{font-family:"Cormorant Garamond",Georgia,serif;font-weight:400;font-size:54px;letter-spacing:.12em;margin:0}
  #nxLogin p{margin:6px 0 26px;color:rgba(255,250,242,.85);font-size:15px;max-width:320px}
  #nxLogin button{width:100%;max-width:340px;min-height:52px;border-radius:99px;border:0;font:inherit;font-weight:700;font-size:16px;margin-top:12px;display:flex;align-items:center;justify-content:center;gap:10px}
  #nxLogin .a{background:#fffaf2;color:#1c1a3a}
  #nxLogin .g{background:rgba(255,255,255,.16);color:#fffaf2;border:1px solid rgba(255,255,255,.4)}
  #nxLogin small{display:block;margin-top:18px;font-size:12px;color:rgba(255,250,242,.75)}
  #nxLogin .lang{position:absolute;top:calc(16px + env(safe-area-inset-top,0px));right:16px;width:auto;min-height:34px;margin:0;padding:0 14px;background:rgba(255,255,255,.14);color:#fffaf2;font-weight:600;font-size:13px}
  #nxLogin .err{color:#ffe3b0;min-height:20px;margin:10px 0 0;font-size:13px}
  </style>
  <button class="lang" type="button" data-nx="lang"></button>
  <div class="orbs"><i></i><i></i></div>
  <h1>NEXA</h1><p data-w="tag"></p><p data-w="sub" style="margin-top:-18px"></p>
  <button class="a" type="button" data-nx="apple"><svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M16.4 12.6c0-2.6 2.1-3.8 2.2-3.9-1.2-1.8-3.1-2-3.7-2-1.6-.2-3.1.9-3.9.9-.8 0-2-.9-3.4-.9-1.7 0-3.3 1-4.2 2.6-1.8 3.1-.5 7.7 1.3 10.2.8 1.2 1.8 2.6 3.1 2.6 1.3-.1 1.7-.8 3.3-.8 1.5 0 1.9.8 3.3.8 1.4 0 2.2-1.2 3.1-2.5 1-1.4 1.4-2.8 1.4-2.9-.1 0-2.5-1-2.5-4.1zM13.9 4.9c.7-.9 1.2-2 1-3.2-1 .1-2.3.7-3 1.6-.7.8-1.2 2-1.1 3.1 1.2.1 2.4-.6 3.1-1.5z"/></svg><span data-w="apple"></span></button>
  <button class="g" type="button" data-nx="google"><svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><path fill="#fff" d="M21.6 12.2c0-.7-.1-1.4-.2-2H12v3.8h5.4a4.6 4.6 0 0 1-2 3v2.5h3.2c1.9-1.7 3-4.3 3-7.3z"/><path fill="#fff" opacity=".85" d="M12 22c2.7 0 5-.9 6.6-2.4l-3.2-2.5c-.9.6-2 1-3.4 1-2.6 0-4.8-1.8-5.6-4.1H3.1v2.6A10 10 0 0 0 12 22z"/><path fill="#fff" opacity=".7" d="M6.4 14c-.2-.6-.3-1.3-.3-2s.1-1.4.3-2V7.4H3.1a10 10 0 0 0 0 9.2L6.4 14z"/><path fill="#fff" opacity=".55" d="M12 6c1.5 0 2.8.5 3.8 1.5l2.9-2.9A10 10 0 0 0 3.1 7.4L6.4 10C7.2 7.7 9.4 6 12 6z"/></svg><span data-w="google"></span></button>
  <div class="err" role="alert"></div>
  <small data-w="fine"></small>`;
  const paint = () => {
    el.querySelectorAll('[data-w]').forEach(n => { n.textContent = w(n.dataset.w); });
    el.querySelector('[data-nx="lang"]').textContent = w('lang');
  };
  paint();
  // Apple sign-in is offered on every platform; on Android it opens Apple's web sign-in.
  el.addEventListener('click', async e => {
    const b = e.target.closest('[data-nx]'); if (!b) return;
    if (b.dataset.nx === 'lang') {
      try { localStorage.setItem('nexa.lang', zh() ? 'en' : 'zh'); } catch {}
      paint(); return;
    }
    const err = el.querySelector('.err'); err.textContent = '';
    el.querySelectorAll('button').forEach(x => { x.disabled = true; });
    try { await (b.dataset.nx === 'apple' ? apple() : google()); }
    catch (x) { if (!/cancel/i.test(String(x?.message || x))) err.textContent = w('fail'); }
    finally { el.querySelectorAll('button').forEach(x => { x.disabled = false; }); }
  });
  document.body.appendChild(el);
}

onAuthStateChanged(auth, u => {
  const had = user;
  user = u;
  if (u) {
    document.getElementById('nxLogin')?.remove();
    if (zh() !== lang0) { location.reload(); return; }
    if (had && had.uid !== u.uid) location.reload();
    ready(u);
  } else if (had) {
    // Signed out: clear this device's copy so the next person starts fresh.
    try { Object.keys(localStorage).filter(k => k.startsWith('nexa.') && k !== 'nexa.lang').forEach(k => localStorage.removeItem(k)); } catch {}
    location.reload();
  } else {
    const show = () => gate();
    document.body ? show() : addEventListener('DOMContentLoaded', show);
  }
});

// ---- window.claude-compatible surface used by app/index.html ----
// db: the app asks for collection('data/users/<id>'); we keep it at users/<uid>/docs.
function collectionFor(path) {
  const uid = path.split('/').pop();
  if (!user || uid !== user.uid) throw new Error('not_signed_in');
  const col = collection(fs, 'users', uid, 'docs');
  return {
    doc: id => ({
      set: v => setDoc(doc(col, id), JSON.parse(JSON.stringify(v))),
      delete: () => deleteDoc(doc(col, id)),
    }),
    get: async () => {
      const snap = await getDocs(col);
      return { metadata: { fromCache: snap.metadata.fromCache }, docs: snap.docs.map(d => ({ id: d.id, data: () => d.data() })) };
    },
  };
}

async function sample(messages, opts = {}) {
  try {
    const r = await askJuno({ messages });
    const text = r.data?.text || '';
    opts.onText?.({ text });
    return { text };
  } catch (e) {
    const code = String(e?.code || '');
    const err = new Error(e?.message || 'failed');
    err.code = code.includes('resource-exhausted') ? 'rate_limited' : code.includes('unauthenticated') ? 'not_granted' : 'failed';
    throw err;
  }
}

window.claude = {
  get account() {
    if (!user) return null;
    return { label: user.email || user.displayName || '', signOut: async () => { if (native) await FirebaseAuthentication.signOut().catch(() => {}); await signOut(auth); } };
  },
  use: async name => {
    await signedIn;
    if (name === 'user') return { id: async () => user.uid };
    if (name === 'db') return { collection: collectionFor };
    if (name === 'sample') return sample;
    return null;
  },
};
