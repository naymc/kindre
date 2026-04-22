const PCM_SCALE = 0x7fff;

function mergeFloat32Chunks(chunks: Float32Array[]) {
  const totalLength = chunks.reduce((sum, chunk) => sum + chunk.length, 0);
  const result = new Float32Array(totalLength);
  let offset = 0;

  for (const chunk of chunks) {
    result.set(chunk, offset);
    offset += chunk.length;
  }

  return result;
}

function downsampleMonoBuffer(
  input: Float32Array,
  inputSampleRate: number,
  targetSampleRate: number,
) {
  if (targetSampleRate >= inputSampleRate) {
    return input;
  }

  const ratio = inputSampleRate / targetSampleRate;
  const newLength = Math.max(1, Math.round(input.length / ratio));
  const result = new Float32Array(newLength);
  let offsetResult = 0;
  let offsetBuffer = 0;

  while (offsetResult < result.length) {
    const nextOffsetBuffer = Math.min(
      input.length,
      Math.round((offsetResult + 1) * ratio),
    );

    let sum = 0;
    let count = 0;

    for (let index = offsetBuffer; index < nextOffsetBuffer; index += 1) {
      sum += input[index];
      count += 1;
    }

    result[offsetResult] = count ? sum / count : 0;
    offsetResult += 1;
    offsetBuffer = nextOffsetBuffer;
  }

  return result;
}

function encodeMonoWav(samples: Float32Array, sampleRate: number) {
  const bytesPerSample = 2;
  const blockAlign = bytesPerSample;
  const buffer = new ArrayBuffer(44 + samples.length * bytesPerSample);
  const view = new DataView(buffer);

  const writeString = (offset: number, value: string) => {
    for (let index = 0; index < value.length; index += 1) {
      view.setUint8(offset + index, value.charCodeAt(index));
    }
  };

  writeString(0, "RIFF");
  view.setUint32(4, 36 + samples.length * bytesPerSample, true);
  writeString(8, "WAVE");
  writeString(12, "fmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * blockAlign, true);
  view.setUint16(32, blockAlign, true);
  view.setUint16(34, 16, true);
  writeString(36, "data");
  view.setUint32(40, samples.length * bytesPerSample, true);

  let offset = 44;

  for (const sample of samples) {
    const clamped = Math.max(-1, Math.min(1, sample));
    view.setInt16(offset, clamped * PCM_SCALE, true);
    offset += bytesPerSample;
  }

  return buffer;
}

function buildWavHeader(dataByteLength: number, sampleRate: number) {
  const bytesPerSample = 2;
  const blockAlign = bytesPerSample;
  const header = new ArrayBuffer(44);
  const view = new DataView(header);

  const writeString = (offset: number, value: string) => {
    for (let index = 0; index < value.length; index += 1) {
      view.setUint8(offset + index, value.charCodeAt(index));
    }
  };

  writeString(0, "RIFF");
  view.setUint32(4, 36 + dataByteLength, true);
  writeString(8, "WAVE");
  writeString(12, "fmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * blockAlign, true);
  view.setUint16(32, blockAlign, true);
  view.setUint16(34, 16, true);
  writeString(36, "data");
  view.setUint32(40, dataByteLength, true);

  return header;
}

export function encodeChunksToWavBlob(
  chunks: Float32Array[],
  inputSampleRate: number,
  targetSampleRate = 16_000,
) {
  const merged = mergeFloat32Chunks(chunks);
  const downsampled = downsampleMonoBuffer(
    merged,
    inputSampleRate,
    targetSampleRate,
  );
  const wavBuffer = encodeMonoWav(downsampled, targetSampleRate);

  return new Blob([wavBuffer], { type: "audio/wav" });
}

export function pcm16BytesToWavBlob(
  pcmBytes: Uint8Array,
  sampleRate = 24_000,
) {
  const wavHeader = buildWavHeader(pcmBytes.byteLength, sampleRate);
  const pcmBuffer = new ArrayBuffer(pcmBytes.byteLength);
  new Uint8Array(pcmBuffer).set(pcmBytes);

  return new Blob([wavHeader, pcmBuffer], { type: "audio/wav" });
}
