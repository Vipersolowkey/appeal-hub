import { initializeApp } from "firebase/app";
import {
  getAuth,
  GoogleAuthProvider,
  onIdTokenChanged,
  signInWithPopup,
  signOut,
} from "firebase/auth";
const env = import.meta.env;
const configured = Boolean(
  env.VITE_FIREBASE_API_KEY &&
  env.VITE_FIREBASE_AUTH_DOMAIN &&
  env.VITE_FIREBASE_PROJECT_ID,
);
const auth = configured
  ? getAuth(
      initializeApp({
        apiKey: env.VITE_FIREBASE_API_KEY,
        authDomain: env.VITE_FIREBASE_AUTH_DOMAIN,
        projectId: env.VITE_FIREBASE_PROJECT_ID,
      }),
    )
  : null;
export function watchAuth(cb: (token: string, name: string) => void) {
  if (!auth) return () => {};
  let alive = true,
    generation = 0;
  const stop = onIdTokenChanged(
    auth,
    (user) => {
      if (!alive) return;
      const version = ++generation;
      if (!user) {
        cb("", "");
        return;
      }
      void user
        .getIdToken()
        .then((token) => {
          if (alive && version === generation)
            cb(token, user.displayName ?? "");
        })
        .catch(() => {
          if (alive && version === generation) cb("", "");
        });
    },
    () => {
      generation++;
      if (alive) cb("", "");
    },
  );
  // onIdTokenChanged alone does not enable the SDK's proactive refresh. getIdToken()
  // is a cache read until the token is within 30s of expiry, then it refreshes and
  // fires the listener above. Offline failures are retried on the next tick.
  const refresh = setInterval(() => {
    auth.currentUser?.getIdToken().catch(() => {});
  }, 20_000);
  return () => {
    alive = false;
    generation++;
    clearInterval(refresh);
    stop();
  };
}
export async function login() {
  if (!auth)
    throw new Error(
      "Firebase chưa cấu hình. Xem README hoặc mở phiên demo cục bộ.",
    );
  await signInWithPopup(auth, new GoogleAuthProvider());
}
export async function logout() {
  if (auth) await signOut(auth);
}
