// SPDX-License-Identifier: FSL-1.1-ALv2
//
// The one place S5 takes up E's seal ring (D-ID-TD-05; TD-ID-Q2 A; CG-TD-D1 A).
// S5 verifies a forwarded envelope's seal and never seals one: the ring built
// here is handed to P3's admit, which verifies the forwarded seal at check
// step 7. The seal P3 computes at step 10 for the stamped envelope is
// discarded by S5, which has no Delivery and returns no envelope
// (verify-only.test.ts proves S5's own sources never seal).
//
// **The seam, carried to the first hosted deployment (TD-ID-Q2 D)**: the
// seal key stays in S4 only, and S5 asks S4 to verify a forwarded seal over a
// signed internal call. This function, and the ring it returns to admit, are
// where that change lands: P3 then takes an injected inbound verifier and
// stamps without a seal. Nothing else in S5 changes. The residual risk for
// M2 is unchanged: verifying and sealing an HMAC need the same key.
import { loadSealKeyRing, type SealKeyRing } from '@soorma/authority';
import type { PlaneGatewayConfiguration } from '@soorma/config';

/** E's seal ring, for admit's verification of forwarded seals. Throws SealKeyRingError: start-up stops. */
export function verificationRing(
  sealKeys: PlaneGatewayConfiguration['secrets']['sealKeys'],
): SealKeyRing {
  return loadSealKeyRing({ current: sealKeys.current, keys: sealKeys.keys });
}
