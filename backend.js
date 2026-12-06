import {initializeApp} from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js';
import {getAuth,signInWithEmailAndPassword,signOut,onAuthStateChanged} from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js';
import {initializeFirestore,persistentLocalCache,collection,doc,getDoc,getDocs,setDoc,deleteDoc,onSnapshot,query,where,writeBatch} from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js';
import {firebaseConfig,LOGIN_EMAIL} from './firebase-config.js';
const app=initializeApp(firebaseConfig);
const auth=getAuth(app);
const db=initializeFirestore(app,{localCache:persistentLocalCache()});
export const backend={
  onAuth(cb){onAuthStateChanged(auth,u=>cb(!!u));},
  login(pin){return signInWithEmailAndPassword(auth,LOGIN_EMAIL,pin);},
  logout(){return signOut(auth);},
  async getConfig(){const s=await getDoc(doc(db,'diplist','config'));return s.exists()?s.data():null;},
  async getImages(){const s=await getDocs(collection(db,'dipimg'));const m={};s.forEach(d=>{m[d.id]=d.data().d;});return m;},
  async seed(obj){
    await setDoc(doc(db,'diplist','config'),obj.config);
    const keys=Object.keys(obj.images);
    for(let i=0;i<keys.length;i+=20){const b=writeBatch(db);keys.slice(i,i+20).forEach(k=>b.set(doc(db,'dipimg',k),{d:obj.images[k]}));await b.commit();}
  },
  watchDips(week,cb){return onSnapshot(query(collection(db,'dips'),where('week','==',week)),s=>{const m={};s.forEach(d=>{m[d.data().item]=d.data();});cb(m);});},
  setDip(week,item,data){return setDoc(doc(db,'dips',week+'_'+item),{week,item,...data});},
  clearDip(week,item){return deleteDoc(doc(db,'dips',week+'_'+item));},
  async getHistory(fromISO){
    const dq=await getDocs(query(collection(db,'dips'),where('week','>=',fromISO)));const oq=await getDocs(query(collection(db,'others'),where('week','>=',fromISO)));
    const a=[];dq.forEach(d=>a.push({kind:'item',...d.data()}));oq.forEach(d=>a.push({kind:'other',...d.data()}));return a;
  },
  watchOther(week,cb){return onSnapshot(query(collection(db,'others'),where('week','==',week)),s=>{const a=[];s.forEach(d=>a.push({id:d.id,...d.data()}));a.sort((x,y)=>x.ts-y.ts);cb(a);});},
  addOther(week,data){return setDoc(doc(collection(db,'others')),{week,...data});},
  delOther(id){return deleteDoc(doc(db,'others',id));}
};
