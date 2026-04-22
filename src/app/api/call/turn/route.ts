import { NextResponse } from "next/server";

import {
  COMPANION_SYSTEM_PROMPT,
  VOICE_COMPANION_TURN_PROMPT,
} from "@/lib/ai/companion-prompt";
import { normalizeHistory } from "@/lib/ai/messages";
import {
  getOpenRouterClient,
  openRouterAudioModel,
  openRouterAudioVoice,
} from "@/lib/ai/openrouter";

export const runtime = "nodejs";

const MAX_AUDIO_BYTES = 2 * 1024 * 1024;
const MAX_HISTORY_ITEMS = 8;
const MAX_HISTORY_CONTENT_LENGTH = 800;
const MAX_HISTORY_TOTAL_LENGTH = 4_800;
const MAX_CALL_ID_LENGTH = 64;
const MAX_MODE_LENGTH = 32;
const STREAM_AUDIO_FORMAT = "pcm16";
const STREAM_AUDIO_SAMPLE_RATE = "24000";

type StreamChunk = {
  choices?: Array<{
    delta?: {
      audio?: {
        data?: string;
        transcript?: string;
      };
      content?: string | null;
    };
  }>;
};

function inferAudioFormat(file: File): string | null {
  const type = file.type.toLowerCase();
  const name = file.name.toLowerCase();

  if (type.includes("wav") || name.endsWith(".wav")) {
    return "wav";
  }

  if (type.includes("mpeg") || type.includes("mp3") || name.endsWith(".mp3")) {
    return "mp3";
  }

  if (type.includes("webm") || name.endsWith(".webm")) {
    return "webm";
  }

  if (
    type.includes("ogg") ||
    type.includes("opus") ||
    name.endsWith(".ogg") ||
    name.endsWith(".opus")
  ) {
    return "ogg";
  }

  if (
    type.includes("mp4") ||
    type.includes("m4a") ||
    name.endsWith(".mp4") ||
    name.endsWith(".m4a")
  ) {
    return "mp4";
  }

  return null;
}

function getTrimmedOptionalString(
  value: FormDataEntryValue | null,
  fieldName: string,
  maxLength: number,
) {
  if (value === null) {
    return {
      ok: true as const,
      data: undefined,
    };
  }

  if (typeof value !== "string") {
    return {
      ok: false as const,
      error: `${fieldName} must be a string when provided.`,
      status: 400,
    };
  }

  const trimmed = value.trim();

  if (!trimmed) {
    return {
      ok: true as const,
      data: undefined,
    };
  }

  if (trimmed.length > maxLength) {
    return {
      ok: false as const,
      error: `${fieldName} is too long.`,
      status: 400,
    };
  }

  return {
    ok: true as const,
    data: trimmed,
  };
}

function logSafeErrorDetails(error: unknown) {
  if (error instanceof Error) {
    const errorWithStatus = error as Error & {
      status?: number;
      code?: string;
      type?: string;
    };

    console.error("Call turn route error", {
      name: errorWithStatus.name,
      status: errorWithStatus.status,
      code: errorWithStatus.code,
      type: errorWithStatus.type,
    });

    return;
  }

  console.error("Call turn route error", {
    name: "UnknownError",
  });
}

function encodeSseEvent(event: string, payload: Record<string, string>) {
  return `event: ${event}\ndata: ${JSON.stringify(payload)}\n\n`;
}

function buildVoiceMessages(
  history: Array<{ role: "user" | "assistant"; content: string }>,
  audioBase64: string,
  inputFormat: string,
) {
  return [
    {
      role: "system",
      content: `${COMPANION_SYSTEM_PROMPT}\n${VOICE_COMPANION_TURN_PROMPT}`,
    },
    ...history,
    {
      role: "user",
      content: [
        {
          type: "text",
          text: VOICE_COMPANION_TURN_PROMPT,
        },
        {
          type: "input_audio",
          input_audio: {
            data: audioBase64,
            format: inputFormat,
          },
        },
      ],
    },
  ];
}

export async function POST(request: Request) {
  const contentType = request.headers.get("content-type");

  if (!contentType?.toLowerCase().includes("multipart/form-data")) {
    return NextResponse.json(
      { error: "Content-Type must be multipart/form-data." },
      { status: 415 },
    );
  }

  const contentLength = Number(request.headers.get("content-length") || 0);

  if (contentLength > MAX_AUDIO_BYTES * 2) {
    return NextResponse.json(
      { error: "Uploaded audio is too large." },
      { status: 413 },
    );
  }

  let formData: FormData;

  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json(
      { error: "Request body must be valid multipart form data." },
      { status: 400 },
    );
  }

  const audioField = formData.get("audio");

  if (!(audioField instanceof File)) {
    return NextResponse.json(
      { error: "audio file is required." },
      { status: 400 },
    );
  }

  if (!audioField.size) {
    return NextResponse.json(
      { error: "audio file must not be empty." },
      { status: 400 },
    );
  }

  if (audioField.size > MAX_AUDIO_BYTES) {
    return NextResponse.json(
      { error: "audio file is too large." },
      { status: 413 },
    );
  }

  const inputFormat = inferAudioFormat(audioField);

  if (!inputFormat) {
    return NextResponse.json(
      { error: "Unsupported audio format." },
      { status: 400 },
    );
  }

  const rawHistory = formData.get("history");
  let parsedHistory: unknown = undefined;

  if (rawHistory !== null) {
    if (typeof rawHistory !== "string") {
      return NextResponse.json(
        { error: "history must be a JSON string when provided." },
        { status: 400 },
      );
    }

    try {
      parsedHistory = JSON.parse(rawHistory);
    } catch {
      return NextResponse.json(
        { error: "history must be valid JSON." },
        { status: 400 },
      );
    }
  }

  const normalizedHistory = normalizeHistory(parsedHistory, {
    maxItems: MAX_HISTORY_ITEMS,
    maxContentLength: MAX_HISTORY_CONTENT_LENGTH,
    maxTotalLength: MAX_HISTORY_TOTAL_LENGTH,
  });

  if (!normalizedHistory.ok) {
    return NextResponse.json(
      { error: normalizedHistory.error },
      { status: normalizedHistory.status },
    );
  }

  const callId = getTrimmedOptionalString(
    formData.get("callId"),
    "callId",
    MAX_CALL_ID_LENGTH,
  );

  if (!callId.ok) {
    return NextResponse.json({ error: callId.error }, { status: callId.status });
  }

  const mode = getTrimmedOptionalString(
    formData.get("mode"),
    "mode",
    MAX_MODE_LENGTH,
  );

  if (!mode.ok) {
    return NextResponse.json({ error: mode.error }, { status: mode.status });
  }

  const audioBuffer = Buffer.from(await audioField.arrayBuffer());
  const audioBase64 = audioBuffer.toString("base64");
  const encoder = new TextEncoder();

  try {
    const completionStream = (await getOpenRouterClient().chat.completions.create(
      {
        model: openRouterAudioModel,
        messages: buildVoiceMessages(
          normalizedHistory.data,
          audioBase64,
          inputFormat,
        ) as never,
        modalities: ["text", "audio"] as never,
        audio: {
          voice: openRouterAudioVoice,
          // Streamed audio output currently needs pcm16 from the provider.
          format: STREAM_AUDIO_FORMAT,
        } as never,
        stream: true,
      },
    )) as AsyncIterable<StreamChunk>;

    let fullTranscript = "";

    const stream = new ReadableStream<Uint8Array>({
      async start(controller) {
        try {
          for await (const chunk of completionStream) {
            if (request.signal.aborted) {
              break;
            }

            const delta = chunk.choices?.[0]?.delta;
            const transcriptDelta =
              typeof delta?.audio?.transcript === "string"
                ? delta.audio.transcript
                : typeof delta?.content === "string"
                  ? delta.content
                  : "";

            if (transcriptDelta) {
              fullTranscript += transcriptDelta;
              controller.enqueue(
                encoder.encode(
                  encodeSseEvent("transcript_delta", { delta: transcriptDelta }),
                ),
              );
            }

            const audioDelta = delta?.audio?.data;

            if (typeof audioDelta === "string" && audioDelta) {
              controller.enqueue(
                encoder.encode(
                  encodeSseEvent("audio_delta", { delta: audioDelta }),
                ),
              );
            }
          }

          controller.enqueue(
            encoder.encode(
              encodeSseEvent("done", {
                transcript: fullTranscript.trim(),
                audioFormat: STREAM_AUDIO_FORMAT,
                audioSampleRate: STREAM_AUDIO_SAMPLE_RATE,
                callId: callId.data || "",
                mode: mode.data || "",
              }),
            ),
          );
          controller.close();
        } catch (error) {
          logSafeErrorDetails(error);

          controller.enqueue(
            encoder.encode(
              encodeSseEvent("error", {
                message: "Unable to complete the voice turn right now.",
              }),
            ),
          );
          controller.close();
        }
      },
    });

    return new Response(stream, {
      status: 200,
      headers: {
        "Content-Type": "text/event-stream; charset=utf-8",
        "Cache-Control": "no-cache, no-transform",
        Connection: "keep-alive",
        "X-Accel-Buffering": "no",
      },
    });
  } catch (error) {
    logSafeErrorDetails(error);

    if (
      error instanceof Error &&
      error.message === "OPENROUTER_API_KEY is not configured."
    ) {
      return NextResponse.json(
        { error: "Server configuration error." },
        { status: 500 },
      );
    }

    return NextResponse.json(
      { error: "Unable to start the voice turn right now." },
      { status: 500 },
    );
  }
}
