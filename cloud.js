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
export const emulator =
  import.meta.env.DEV && import.meta.env.MODE === "emulator";
const config = emulator
  ? {
      projectId: "demo-class",
      apiKey: "emulator-only",
      authDomain: "localhost",
    }
  : {
      projectId: "my-class-a3535",
      authDomain: "my-class-a3535.firebaseapp.com",
      storageBucket: "my-class-a3535.firebasestorage.app",
      messagingSenderId: "158162812100",
      apiKey: import.meta.env.VITE_API_KEY,
      appId: import.meta.env.VITE_APP_ID,
    };
export const app = initializeApp(config),
  auth = getAuth(app);
if (emulator) {
  connectAuthEmulator(auth, "http://127.0.0.1:9099", { disableWarnings: true });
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
export const currentUid = () => auth.currentUser?.uid;
