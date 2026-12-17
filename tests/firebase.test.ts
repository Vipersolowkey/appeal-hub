import { expect, it, vi } from "vitest";
const sdk = vi.hoisted(() => ({ verifyIdToken: vi.fn() }));
vi.mock("firebase-admin/auth", () => ({ getAuth: () => sdk }));
import { verifyFirebaseToken } from "../server/firebase";
it("delegates JWT checks and revocation to Firebase Admin", async () => {
  sdk.verifyIdToken.mockResolvedValueOnce({
    uid: "firebase-fixture",
    name: "Fixture",
  });
  expect(await verifyFirebaseToken("opaque-test-token")).toEqual({
    uid: "firebase-fixture",
    name: "Fixture",
  });
  expect(sdk.verifyIdToken).toHaveBeenCalledWith("opaque-test-token", true);
});
it("propagates revoked/invalid token errors to the 401 auth boundary", async () => {
  sdk.verifyIdToken.mockRejectedValueOnce(new Error("auth/id-token-revoked"));
  await expect(verifyFirebaseToken("revoked-test-token")).rejects.toThrow(
    "auth/id-token-revoked",
  );
});
