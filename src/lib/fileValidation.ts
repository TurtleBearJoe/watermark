import { ACCEPTED_MIME_TYPES, MAX_FILE_SIZE_BYTES, MAX_IMAGE_PIXELS } from "../constants";

export interface ValidationResult {
  valid: boolean;
  error?: string;
}

// Magic byte signatures for accepted file types
const SIGNATURES: Uint8Array[] = [
  new Uint8Array([0xff, 0xd8, 0xff]),                // JPEG
  new Uint8Array([0x89, 0x50, 0x4e, 0x47]),          // PNG
  new Uint8Array([0x47, 0x49, 0x46]),                 // GIF
  new Uint8Array([0x52, 0x49, 0x46, 0x46]),          // WebP (RIFF header)
  new Uint8Array([0x42, 0x4d]),                       // BMP
  new Uint8Array([0x49, 0x49, 0x2a, 0x00]),          // TIFF (little-endian)
  new Uint8Array([0x4d, 0x4d, 0x00, 0x2a]),          // TIFF (big-endian)
  new Uint8Array([0x25, 0x50, 0x44, 0x46]),          // PDF (%PDF)
];

function matchesMagicBytes(header: Uint8Array): boolean {
  return SIGNATURES.some((sig) =>
    sig.every((byte, i) => header[i] === byte)
  );
}

export function validateFile(file: File): ValidationResult {
  if (file.size > MAX_FILE_SIZE_BYTES) {
    return { valid: false, error: "File exceeds the 50 MB limit." };
  }
  if (!(ACCEPTED_MIME_TYPES as readonly string[]).includes(file.type)) {
    return {
      valid: false,
      error:
        "Unsupported format. Please upload a JPEG, PNG, WebP, BMP, TIFF, GIF, or PDF.",
    };
  }
  return { valid: true };
}

/** Async validation that checks actual file content (magic bytes). */
export async function validateFileDeep(file: File): Promise<ValidationResult> {
  const sync = validateFile(file);
  if (!sync.valid) return sync;

  const header = new Uint8Array(await file.slice(0, 16).arrayBuffer());
  if (!matchesMagicBytes(header)) {
    return {
      valid: false,
      error: "File content does not match its extension. It may be corrupted or mislabeled.",
    };
  }
  return { valid: true };
}

/** Check whether decoded image dimensions are within safe limits. */
export function validateDimensions(width: number, height: number): ValidationResult {
  const pixels = width * height;
  if (pixels > MAX_IMAGE_PIXELS) {
    const mp = (MAX_IMAGE_PIXELS / 1_000_000).toFixed(0);
    return {
      valid: false,
      error: `Image is too large (${(pixels / 1_000_000).toFixed(1)} MP). Maximum is ${mp} MP.`,
    };
  }
  if (width <= 0 || height <= 0) {
    return { valid: false, error: "Image has invalid dimensions." };
  }
  return { valid: true };
}
