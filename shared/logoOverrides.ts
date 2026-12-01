interface LogoPatch {
  type: string;
  path: readonly unknown[];
  value?: unknown;
}

function record(value: unknown): Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : {};
}

function assetReference(image: unknown): unknown {
  return record(record(image).asset)._ref;
}

/** Considera solo la sostituzione/rimozione dell'asset, non ritaglio o avanzamento upload. */
export function logoAssetChanged(currentImage: unknown, patches: readonly LogoPatch[]): boolean {
  let image = currentImage;
  for (const patch of patches) {
    if (!['set', 'setIfMissing', 'unset'].includes(patch.type)) continue;
    const path = patch.path;
    if (path.length > 2 || (path.length > 0 && path[0] !== 'asset') || (path.length === 2 && path[1] !== '_ref')) continue;

    const current = path.length === 0 ? image : path.length === 1 ? record(image).asset : assetReference(image);
    if (patch.type === 'setIfMissing' && current !== undefined && current !== null) continue;
    const next = patch.type === 'unset' ? undefined : patch.value;
    if (path.length === 0) image = next;
    else if (path.length === 1) image = { ...record(image), asset: next };
    else image = { ...record(image), asset: { ...record(record(image).asset), _ref: next } };
  }
  return assetReference(image) !== assetReference(currentImage);
}
