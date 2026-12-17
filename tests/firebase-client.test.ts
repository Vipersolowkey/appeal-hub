// @vitest-environment jsdom
import { afterEach, beforeEach, it, expect, vi } from "vitest";
type FakeUser = { displayName: string; getIdToken: () => Promise<string> };
const sdk = vi.hoisted(() => ({
  callbacks: [] as ((user: FakeUser | null) => void)[],
  stop: vi.fn(),
  popup: vi.fn().mockResolvedValue(undefined),
  signOut: vi.fn().mockResolvedValue(undefined),
  auth: { fixture: true },
}));
vi.mock("firebase/app", () => ({ initializeApp: () => ({}) }));
vi.mock("firebase/auth", () => ({
  getAuth: () => sdk.auth,
  GoogleAuthProvider: class GoogleAuthProvider {},
  onIdTokenChanged: (_auth: unknown, cb: (u: FakeUser | null) => void) => {
    sdk.callbacks.push(cb);
    return sdk.stop;
  },
  signInWithPopup: sdk.popup,
  signOut: sdk.signOut,
}));
beforeEach(() => {
  vi.resetModules();
  sdk.callbacks.length = 0;
  vi.clearAllMocks();
  for (const key of [
    "VITE_FIREBASE_API_KEY",
    "VITE_FIREBASE_AUTH_DOMAIN",
    "VITE_FIREBASE_PROJECT_ID",
  ])
    vi.stubEnv(key, "test-only-public-config");
});
afterEach(() => vi.unstubAllEnvs());
it("ignores late tokens from the prior account and ignores callbacks after unsubscribe", async () => {
  const { watchAuth } = await import("../src/auth");
  const receive = vi.fn();
  const close = watchAuth(receive);
  let finish!: (token: string) => void;
  sdk.callbacks[0]({
    displayName: "Old",
    getIdToken: () =>
      new Promise((r) => {
        finish = r;
      }),
  });
  sdk.callbacks[0]({
    displayName: "New",
    getIdToken: async () => "new-fixture-token",
  });
  await Promise.resolve();
  finish("old-fixture-token");
  await Promise.resolve();
  expect(receive).toHaveBeenCalledExactlyOnceWith("new-fixture-token", "New");
  close();
  sdk.callbacks[0](null);
  expect(receive).toHaveBeenCalledTimes(1);
  expect(sdk.stop).toHaveBeenCalledOnce();
});
it("uses the modular Google popup flow and signOut", async () => {
  const { login, logout } = await import("../src/auth");
  await login();
  expect(sdk.popup).toHaveBeenCalledOnce();
  expect(sdk.popup.mock.calls[0][0]).toBe(sdk.auth);
  await logout();
  expect(sdk.signOut).toHaveBeenCalledWith(sdk.auth);
});
it("keeps asking the SDK for a fresh token while signed in, and stops on unsubscribe", async () => {
  vi.useFakeTimers();
  const getIdToken = vi.fn().mockResolvedValue("fixture-token");
  Object.assign(sdk.auth, { currentUser: { getIdToken } });
  try {
    const { watchAuth } = await import("../src/auth");
    const close = watchAuth(vi.fn());
    // Firebase tokens last 1h and the SDK only refreshes them when getIdToken() is called.
    await vi.advanceTimersByTimeAsync(61 * 60 * 1000);
    expect(getIdToken.mock.calls.length).toBeGreaterThanOrEqual(120);
    close();
    getIdToken.mockClear();
    await vi.advanceTimersByTimeAsync(5 * 60 * 1000);
    expect(getIdToken).not.toHaveBeenCalled();
  } finally {
    Object.assign(sdk.auth, { currentUser: null });
    vi.useRealTimers();
  }
});
