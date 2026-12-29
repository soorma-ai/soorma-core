// SPDX-License-Identifier: FSL-1.1-ALv2
//
// The start-up self-check, S5's (CG-TC-A3 A; U4 D-ID-TD-22): S2 refuses to
// start unless this runtime carries numbers by their source text. **No
// fallback**: a runtime without JSON.rawJSON, JSON.isRawJSON, and the
// reviver's source-text context does not run S2, because the human's trace
// read returns each recorded item's numbers as stored (each a JSON.rawJSON of
// its text, through readItems), which only such a runtime can write.
import { ConfigurationError } from '@soorma/config';
import { hasRawJson, parseRawNumbers } from '@soorma/jcs';

/** An integer above 2^53: a double cannot hold it, so only its source text survives. */
const PROBE = '[12345678901234567890]';

/** Throws ConfigurationError unless the runtime round-trips a number by its source text. */
export function checkRawJson(): void {
  if (!hasRawJson())
    throw new ConfigurationError([
      'this runtime has no JSON.rawJSON and JSON.isRawJSON: S2 cannot return recorded numbers as stored',
    ]);
  let written: string;
  try {
    written = JSON.stringify(parseRawNumbers(PROBE));
  } catch {
    written = '';
  }
  if (written !== PROBE)
    throw new ConfigurationError([
      'this runtime does not round-trip a number by its source text: S2 cannot return recorded numbers as stored',
    ]);
}
