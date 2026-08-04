// puffcoble-ts — revision number to letter-string.
//
// Faithful port of PuffcoBLE's `utils/utils.py PuffcoUtils.revision_number_to_string`.
// Puffco firmware encodes revisions as integers mapped to a
// Crockford-like alphabet (skipping I, L, O, S, Q, W, X, Y... actually
// PuffcoBLE's alphabet is `ABCDEFGHJKMNPRTUVWXYZ` — missing I, L, O, Q, S).

const REV_LETTERS = 'ABCDEFGHJKMNPRTUVWXYZ';

export function revisionNumberToString(value: number): string {
  if (typeof value !== 'number' || !Number.isFinite(value) || value < 0) {
    return String(value);
  }
  if (value === 0) return 'X*';
  let shift = value - 1;
  let out = '';
  while (shift >= 0) {
    out = REV_LETTERS[shift % REV_LETTERS.length]! + out;
    shift = Math.floor(shift / REV_LETTERS.length) - 1;
  }
  return out;
}