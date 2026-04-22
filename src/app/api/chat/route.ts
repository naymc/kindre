import { NextResponse } from "next/server";

import { COMPANION_SYSTEM_PROMPT } from "@/lib/ai/companion-prompt";
import {
  normalizeChatRequest,
  type ChatHistoryItem,
} from "@/lib/ai/messages";
import { getOpenRouterClient, openRouterModel } from "@/lib/ai/openrouter";

export const runtime = "nodejs";

type ProviderMessage = {
  role: "system" | "user" | "assistant";
  content: string;
};

function toProviderMessages(
  history: ChatHistoryItem[],
  message: string,
): ProviderMessage[] {
  return [
    {
      role: "system",
      content: COMPANION_SYSTEM_PROMPT,
    },
    ...history,
    {
      role: "user",
      content: message,
    },
  ];
}

function logSafeErrorDetails(error: unknown) {
  if (error instanceof Error) {
    const errorWithStatus = error as Error & {
      status?: number;
      code?: string;
      type?: string;
    };

    console.error("Chat route error", {
      name: errorWithStatus.name,
      status: errorWithStatus.status,
      code: errorWithStatus.code,
      type: errorWithStatus.type,
    });

    return;
  }

  console.error("Chat route error", {
    name: "UnknownError",
  });
}

export async function POST(request: Request) {
  const contentType = request.headers.get("content-type");

  if (!contentType?.toLowerCase().includes("application/json")) {
    return NextResponse.json(
      { error: "Content-Type must be application/json." },
      { status: 415 },
    );
  }

  let requestBody: unknown;

  try {
    requestBody = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Request body must be valid JSON." },
      { status: 400 },
    );
  }

  const normalizedRequest = normalizeChatRequest(requestBody);

  if (!normalizedRequest.ok) {
    return NextResponse.json(
      { error: normalizedRequest.error },
      { status: normalizedRequest.status },
    );
  }

  try {
    const completion = await getOpenRouterClient().chat.completions.create({
      model: openRouterModel,
      messages: toProviderMessages(
        normalizedRequest.data.history,
        normalizedRequest.data.message,
      ),
    });

    const reply = completion.choices[0]?.message?.content?.trim();

    if (!reply) {
      console.error("Chat route error", {
        name: "InvalidProviderResponse",
      });

      return NextResponse.json(
        { error: "The AI provider returned an empty reply." },
        { status: 502 },
      );
    }

    return NextResponse.json({ reply });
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
      { error: "Unable to generate a reply right now." },
      { status: 500 },
    );
  }
}
