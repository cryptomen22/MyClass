import {
  initializeTestEnvironment,
  assertFails,
} from "@firebase/rules-unit-testing";
import { doc, getDoc, setDoc, updateDoc, onSnapshot } from "firebase/firestore";
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import { empty } from "../model.js";
const env = await initializeTestEnvironment({
  projectId: "demo-class",
  firestore: {
    host: "127.0.0.1",
    port: 8787,
    rules: readFileSync("firestore.rules", "utf8"),
  },
});
try {
  await env.clearFirestore();
  const session = (uid, provider = "password") =>
    env
      .authenticatedContext(uid, {
        email_verified: false,
        firebase: { sign_in_provider: provider },
      })
      .firestore();
  const owner = session("owner"),
    student = session("member"),
    other = session("other");
  const room = (db) => doc(db, "classes/test"),
    access = (db) => doc(room(db), "access/member");
  const data = {
    school: "Example",
    grade: "8B",
    owner: "owner",
    revision: 0,
    schedule: empty(),
  };
  await assertFails(setDoc(room(session("owner", "anonymous")), data));
  await setDoc(room(owner), data);
  await assertFails(getDoc(room(other)));
  await assertFails(getDoc(room(env.unauthenticatedContext().firestore())));
  await setDoc(access(student), { role: "pending" });
  await assertFails(getDoc(room(student)));
  await assertFails(updateDoc(access(student), { role: "member" }));
  await updateDoc(access(owner), { role: "member" });
  assert.equal((await getDoc(room(student))).data().grade, "8B");
  const change = {
    revision: 1,
    schedule: {
      ...empty(),
      events: [{ title: "Fair", date: "2026-02-01", id: "one" }],
    },
  };
  await assertFails(updateDoc(room(student), change));
  const receive = new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(Error("timeout")), 7000);
    const stop = onSnapshot(
      room(student),
      (snap) => {
        if (snap.data().revision === 1) {
          clearTimeout(timer);
          stop();
          resolve(snap.data().schedule);
        }
      },
      reject,
    );
  });
  await updateDoc(room(owner), change);
  assert.deepEqual(await receive, change.schedule);
  await assertFails(updateDoc(room(owner), change));
  console.log("Rules and live sync passed");
} finally {
  await env.cleanup();
}
