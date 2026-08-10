/**
 * ==========================================
 * DATEI: utils/fileUtils.ts
 * ZWECK: Konvertierung zwischen ArrayBuffer und Base64 (Single Source of Truth)
 * ==========================================
 */

/**
 * Wandelt einen ArrayBuffer in einen Base64-String um.
 * @param buffer - Roh-Bytes
 * @returns Base64-kodierter String
 */
export function arrayBufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer)
  let binary = ''
  const CHUNK_SIZE = 0x8000
  for (let i = 0; i < bytes.length; i += CHUNK_SIZE) {
    binary += String.fromCharCode(...bytes.subarray(i, i + CHUNK_SIZE))
  }
  return btoa(binary)
}

/**
 * Dekodiert einen Base64-String zurück in einen ArrayBuffer.
 * @param base64 - Base64-kodierte Bytes
 * @returns Roher ArrayBuffer
 */
export function base64ToArrayBuffer(base64: string): ArrayBuffer {
  const binary = atob(base64)
  const bytes = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i)
  }
  return bytes.buffer
}
