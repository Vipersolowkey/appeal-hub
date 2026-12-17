import { getAuth } from "firebase-admin/auth";
import type { Identity } from "./app";
// Testable SDK boundary. JWT signature/issuer/expiry and revocation remain Admin SDK's job.
export async function verifyFirebaseToken(token: string): Promise<Identity> {
  const user = await getAuth().verifyIdToken(token, true);
  return { uid: user.uid, name: user.name };
}
