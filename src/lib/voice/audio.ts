import { pcm16BytesToWavBlob } from "@/lib/voice/wav";

function bytesFromBase64(base64: string) {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);

  for (let index = 0; index < binary.length; index += 1) {
    bytes[index] = binary.charCodeAt(index);
  }

  return bytes;
}

function concatUint8Arrays(arrays: Uint8Array[]) {
  const totalLength = arrays.reduce((sum, array) => sum + array.length, 0);
  const merged = new Uint8Array(totalLength);
  let offset = 0;

  for (const array of arrays) {
    merged.set(array, offset);
    offset += array.length;
  }

  return merged;
}

export function audioBlobFromBase64Chunks(
  chunks: string[],
  mimeType: string,
): Blob | null {
  if (!chunks.length) {
    return null;
  }

  const bytes = concatUint8Arrays(chunks.map(bytesFromBase64));

  return new Blob([bytes], { type: mimeType });
}

export function pcm16WavBlobFromBase64Chunks(
  chunks: string[],
  sampleRate = 24_000,
): Blob | null {
  if (!chunks.length) {
    return null;
  }

  const pcmBytes = concatUint8Arrays(chunks.map(bytesFromBase64));

  return pcm16BytesToWavBlob(pcmBytes, sampleRate);
}

export function stopAudioPlayback(
  audioElement: HTMLAudioElement | null,
  objectUrl: string | null,
) {
  if (audioElement) {
    audioElement.pause();
    audioElement.removeAttribute("src");
    audioElement.load();
  }

  if (objectUrl) {
    URL.revokeObjectURL(objectUrl);
  }
}
