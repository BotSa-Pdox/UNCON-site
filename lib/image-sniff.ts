/** Detect the real image type from the first bytes so a renamed file cannot be uploaded as an image. */
export function sniffImage(bytes: Buffer): { mime: string; ext: string } | null {
  if (bytes.length > 12 && bytes.subarray(0, 3).toString('hex') === 'ffd8ff') return { mime: 'image/jpeg', ext: 'jpg' }
  if (bytes.length > 8 && bytes.subarray(0, 8).toString('hex') === '89504e470d0a1a0a') return { mime: 'image/png', ext: 'png' }
  if (bytes.length > 12 && bytes.subarray(0, 4).toString() === 'RIFF' && bytes.subarray(8, 12).toString() === 'WEBP') return { mime: 'image/webp', ext: 'webp' }
  if (bytes.length > 6 && ['GIF87a', 'GIF89a'].includes(bytes.subarray(0, 6).toString())) return { mime: 'image/gif', ext: 'gif' }
  return null
}
