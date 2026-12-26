// SPDX-License-Identifier: FSL-1.1-ALv2
//
// submitSpans' parse boundary, check step 6 (BR-TD-03; TD-Q1 A; DO-8;
// CG-TD-D4 A). Refused whole, malformed_request with the failing pointer:
// - a media type other than application/json, an empty body, a body that is
//   not UTF-8 (a raw lone surrogate is not UTF-8), or not JSON: pointer "";
// - a top level that is not an object: "";
// - resourceSpans present and not an array, or an entry of it not an object;
//   scopeSpans likewise; spans present and not an array;
// - an escaped lone surrogate outside any item: in a top-level member other
//   than resourceSpans, or in a resource or scope group with no item under it,
//   at the pointer of the string or member name that holds it.
// Everything below a spans array is per item, and the judge's: an escaped
// lone surrogate in an item, its resource or its scope rejects that item as
// `type` (BR-TD-09). An absent container is empty, so `{}` is a submission of
// zero items. Numbers are parsed as doubles (SC-FD-A6 C).
import { ProblemError } from '@soorma/service-kit';

const JSON_TYPE = /^application\/json\s*(;\s*charset=utf-8\s*)?$/i;

type Json = Record<string, unknown>;

const isObject = (v: unknown): v is Json =>
  typeof v === 'object' && v !== null && !Array.isArray(v);

const escape = (s: string): string => s.replace(/~/g, '~0').replace(/\//g, '~1');

/** A refusal at step 6; the detail is fixed text, never a value from the body. */
export class ParseRefusal extends ProblemError {
  constructor(pointer: string, detail: string) {
    super('malformed_request', { errors: [{ pointer, detail }] });
  }
}

/** True if the string holds a UTF-16 surrogate not paired. */
export function hasLoneSurrogate(s: string): boolean {
  for (let i = 0; i < s.length; i += 1) {
    const c = s.charCodeAt(i);
    if (c >= 0xd800 && c <= 0xdbff) {
      const d = i + 1 < s.length ? s.charCodeAt(i + 1) : 0;
      if (d >= 0xdc00 && d <= 0xdfff) i += 1;
      else return true;
    } else if (c >= 0xdc00 && c <= 0xdfff) return true;
  }
  return false;
}

/** The pointer of the first string or member name under `root` holding a lone surrogate. Iterative. */
function surrogateAt(root: unknown, at: string): string | undefined {
  const stack: [unknown, string][] = [[root, at]];
  while (stack.length > 0) {
    const [value, pointer] = stack.pop()!;
    if (typeof value === 'string') {
      if (hasLoneSurrogate(value)) return pointer;
    } else if (Array.isArray(value)) {
      for (let i = value.length - 1; i >= 0; i -= 1) stack.push([value[i], `${pointer}/${i}`]);
    } else if (isObject(value)) {
      const keys = Object.keys(value);
      for (let i = keys.length - 1; i >= 0; i -= 1) {
        const key = keys[i]!;
        const child = `${pointer}/${escape(key)}`;
        if (hasLoneSurrogate(key)) return child;
        stack.push([value[key], child]);
      }
    }
  }
  return undefined;
}

const NOT_JSON = 'The body must be JSON (application/json), in UTF-8';

/** The body past the parse boundary, or a ParseRefusal. */
export function parseSubmission(bytes: Buffer, contentType: unknown): unknown {
  if (bytes.length === 0 || typeof contentType !== 'string' || !JSON_TYPE.test(contentType))
    throw new ParseRefusal('', NOT_JSON);
  let body: unknown;
  try {
    body = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes)) as unknown;
  } catch {
    throw new ParseRefusal('', NOT_JSON);
  }
  if (!isObject(body)) throw new ParseRefusal('', 'The body must be a JSON object');

  for (const key of Object.keys(body)) {
    if (key === 'resourceSpans') continue;
    const found = hasLoneSurrogate(key)
      ? `/${escape(key)}`
      : surrogateAt(body[key], `/${escape(key)}`);
    if (found !== undefined) throw new ParseRefusal(found, 'A string here is not valid Unicode');
  }

  const resourceSpans = body.resourceSpans;
  if (resourceSpans === undefined) return body;
  if (!Array.isArray(resourceSpans))
    throw new ParseRefusal('/resourceSpans', 'resourceSpans must be an array');
  for (const [r, rs] of resourceSpans.entries()) {
    const rAt = `/resourceSpans/${r}`;
    if (!isObject(rs)) throw new ParseRefusal(rAt, 'Each resourceSpans entry must be an object');
    const scopeSpans = rs.scopeSpans;
    let itemsUnderResource = 0;
    if (scopeSpans !== undefined) {
      if (!Array.isArray(scopeSpans))
        throw new ParseRefusal(`${rAt}/scopeSpans`, 'scopeSpans must be an array');
      for (const [s, ss] of scopeSpans.entries()) {
        const sAt = `${rAt}/scopeSpans/${s}`;
        if (!isObject(ss)) throw new ParseRefusal(sAt, 'Each scopeSpans entry must be an object');
        const spans = ss.spans;
        if (spans !== undefined && !Array.isArray(spans))
          throw new ParseRefusal(`${sAt}/spans`, 'spans must be an array');
        const items = Array.isArray(spans) ? spans.length : 0;
        itemsUnderResource += items;
        if (items === 0) {
          const found = surrogateAt(ss, sAt);
          if (found !== undefined)
            throw new ParseRefusal(found, 'A string here is not valid Unicode');
        }
      }
    }
    if (itemsUnderResource === 0) {
      const found = surrogateAt(rs, rAt);
      if (found !== undefined) throw new ParseRefusal(found, 'A string here is not valid Unicode');
    }
  }
  return body;
}
