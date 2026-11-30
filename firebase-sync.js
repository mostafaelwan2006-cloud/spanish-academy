import { firebaseConfig } from './firebase-config.js';
import { initializeApp } from 'https://www.gstatic.com/firebasejs/11.6.0/firebase-app.js';
import { getAuth, onAuthStateChanged, createUserWithEmailAndPassword, signInWithEmailAndPassword, signOut } from 'https://www.gstatic.com/firebasejs/11.6.0/firebase-auth.js';
import { getFirestore, doc, getDoc, setDoc, serverTimestamp } from 'https://www.gstatic.com/firebasejs/11.6.0/firebase-firestore.js'; createUserWithEmailAndPassword, signInWithEmailAndPassword, signOut } from 'firebase/auth';
import { getFirestore, doc, getDoc, setDoc, serverTimestamp } from 'firebase/firestore';

const mount = document.createElement('section');
mount.id = 'cloudAccount'; mount.style.cssText = 'margin:14px 20px 0;padding:14px;border:1px solid #e4eae5;border-radius:16px;background:#fff;color:#172b27';
mount.innerHTML = `<b>Account & cloud backup</b><div id="cloudStatus" style="margin:6px 0;font-size:13px;color:#71817b">Cloud sync is not configured.</div><div id="cloudForm" style="display:flex;gap:8px;flex-wrap:wrap"><input id="cloudEmail" type="email" placeholder="Email" style="padding:10px;flex:1;min-width:130px;border:1px solid #ddd;border-radius:10px"><input id="cloudPassword" type="password" placeholder="Password (6+ characters)" style="padding:10px;flex:1;min-width:130px;border:1px solid #ddd;border-radius:10px"><button id="cloudLogin" style="padding:10px;border-radius:10px;background:#155e52;color:white">Log in</button><button id="cloudSignup" style="padding:10px;border-radius:10px;background:#d9f3e7;color:#155e52">Create account</button><button id="cloudLogout" style="padding:10px;border-radius:10px;background:#eee;display:none">Log out</button><button id="cloudSync" style="padding:10px;border-radius:10px;background:#f0b44d;color:#172b27">Sync now</button></div>`;
const header = document.querySelector('.header'); header.insertAdjacentElement('afterend', mount);
const statusEl = document.getElementById('cloudStatus');
let auth, db, user=null, debounce;
const configured = Object.values(firebaseConfig).every(v => typeof v === 'string' && v.length && !v.includes('REPLACE_ME'));
const status = (s) => statusEl.textContent=s;
function stateNow(){ try{return JSON.parse(localStorage.getItem('sa_state')||'{}')}catch{return {}} }
function setLocal(s){localStorage.setItem('sa_state',JSON.stringify(s)); if(typeof window.restoreAcademyState==='function') window.restoreAcademyState(s);}
if(configured){
 try { const app=initializeApp(firebaseConfig);auth=getAuth(app);db=getFirestore(app);
 onAuthStateChanged(auth,async u=>{user=u;document.getElementById('cloudLogin').style.display=u?'none':'';document.getElementById('cloudSignup').style.display=u?'none':'';document.getElementById('cloudLogout').style.display=u?'':'none';if(!u){status('Signed out. Your progress remains saved on this device.');return;}status('Signed in. Checking cloud backup…');try{const ref=doc(db,'users',u.uid,'data','progress');const snap=await getDoc(ref);if(snap.exists()){const cloud=snap.data().state||{};const local=stateNow(); // Keep local data if it has progress; otherwise restore cloud backup.
 const localHas=Object.keys(local).length>0; if(!localHas)setLocal(cloud); else status('Signed in. Local progress retained; use manual sync if needed.');}else await setDoc(ref,{state:stateNow(),updatedAt:serverTimestamp()});status('Cloud account active. Progress sync is ready.');}catch(e){status('Cloud sync error: '+e.message);}});
 }catch(e){status('Firebase initialization error: '+e.message);}
}else status('Add your Firebase Web App config in www/firebase-config.js to activate cloud accounts.');
async function account(fn){if(!configured){status('Firebase is not configured yet. Follow the setup guide.');return;}const email=document.getElementById('cloudEmail').value.trim(),password=document.getElementById('cloudPassword').value;if(!email||password.length<6){status('Enter an email and a password of at least 6 characters.');return;}try{await fn(auth,email,password);}catch(e){status(e.message.replace('Firebase:',''));}}
document.getElementById('cloudLogin').onclick=()=>account(signInWithEmailAndPassword);
document.getElementById('cloudSignup').onclick=()=>account(createUserWithEmailAndPassword);
document.getElementById('cloudLogout').onclick=()=>signOut(auth);document.getElementById('cloudSync').onclick=()=>window.firebaseManualSync?.();
window.firebaseSyncSave=async s=>{if(!user||!db)return;clearTimeout(debounce);debounce=setTimeout(async()=>{try{await setDoc(doc(db,'users',user.uid,'data','progress'),{state:s,updatedAt:serverTimestamp()});status('Progress synced to cloud.');}catch(e){status('Sync failed: '+e.message);}},900);};
window.firebaseManualSync=async()=>{if(!user||!db){status('Sign in first to sync.');return;}try{await setDoc(doc(db,'users',user.uid,'data','progress'),{state:stateNow(),updatedAt:serverTimestamp()});status('Manual cloud sync complete.');}catch(e){status('Sync failed: '+e.message);}};
