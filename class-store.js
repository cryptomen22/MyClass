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
import { app, auth, emulator } from "./cloud";
const db = getFirestore(app);
if (emulator) connectFirestoreEmulator(db, "127.0.0.1", 8787);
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
