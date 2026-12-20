import { initializeApp } from "firebase/app";
import {
  connectAuthEmulator,
  getAuth,
  onAuthStateChanged,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  sendPasswordResetEmail,
  sendEmailVerification,
  signOut,
} from "firebase/auth";
import {
  connectFirestoreEmulator,
  getFirestore,
  doc,
  collection,
  setDoc,
  updateDoc,
  onSnapshot,
  deleteDoc,
} from "firebase/firestore";
import { empty } from "./model";
const emulator = import.meta.env.DEV && import.meta.env.MODE === "emulator";
const config = emulator
  ? {
      projectId: "demo-class",
      apiKey: "emulator-only",
      authDomain: "localhost",
    }
  : {
      projectId: "my-class-a3535",
      authDomain: "my-class-a3535.firebaseapp.com",
      apiKey: import.meta.env.VITE_API_KEY,
      appId: import.meta.env.VITE_APP_ID,
    };
const app = initializeApp(config),
  auth = getAuth(app),
  db = getFirestore(app);
if (emulator) {
  connectAuthEmulator(auth, "http://127.0.0.1:9099", { disableWarnings: true });
  connectFirestoreEmulator(db, "127.0.0.1", 8787);
}
export function watch(fn) {
  return onAuthStateChanged(auth, fn);
}
export async function login(mode, email, password, lang) {
  auth.languageCode = lang;
  if (mode === "reset") return sendPasswordResetEmail(auth, email);
  if (mode === "register") {
    const { user } = await createUserWithEmailAndPassword(
      auth,
      email,
      password,
    );
    return sendEmailVerification(user);
  }
  if (mode === "verify") return sendEmailVerification(auth.currentUser);
  if (mode === "refresh") {
    const u = auth.currentUser;
    await u.reload();
    await u.getIdToken(true);
    return u;
  }
  return signInWithEmailAndPassword(auth, email, password);
}
export const logout = () => signOut(auth);
const ref = (id) => doc(db, "classes", id);
const access = (id, user = auth.currentUser.uid) =>
  doc(ref(id), "access", user);
export async function create(school, grade) {
  const r = doc(collection(db, "classes"));
  await setDoc(r, {
    school,
    grade,
    owner: auth.currentUser.uid,
    schedule: empty(),
    revision: 0,
  });
  return r.id;
}
export const request = (id) => setDoc(access(id), { role: "pending" });
export const approve = (id, user, yes) =>
  yes
    ? updateDoc(access(id, user), { role: "member" })
    : deleteDoc(access(id, user));
export const subscribe = (id, fn, error) =>
  onSnapshot(
    ref(id),
    { includeMetadataChanges: true },
    (snap) => {
      if (!snap.metadata.hasPendingWrites) fn(snap.data());
    },
    error,
  );
export const members = (id, fn, error) =>
  onSnapshot(
    collection(ref(id), "access"),
    (snap) => fn(snap.docs.map((d) => ({ id: d.id, ...d.data() }))),
    error,
  );
export const status = (id, fn, error) =>
  onSnapshot(access(id), (snap) => fn(snap.data()?.role), error);
export const save = (id, schedule, revision) =>
  updateDoc(ref(id), { schedule, revision: revision + 1 });
