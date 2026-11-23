/** Positive movement shrinks the sheet; a small drag returns to its current state. */
export function resolveSheetSnap(compact: boolean, deltaY: number, velocityY = 0) {
  if (deltaY > 38 || (deltaY > 8 && velocityY > 0.45)) return true;
  if (deltaY < -38 || (deltaY < -8 && velocityY < -0.45)) return false;
  return compact;
}
