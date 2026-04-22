import "server-only";

import OpenAI from "openai";

const OPENROUTER_BASE_URL = "https://openrouter.ai/api/v1";
const FALLBACK_MODEL = "openai/gpt-5.4-mini";
const FALLBACK_AUDIO_MODEL = "openai/gpt-audio-mini";
const FALLBACK_AUDIO_VOICE = "alloy";
const FALLBACK_AUDIO_FORMAT = "wav";

const openRouterHeaders = {
  ...(process.env.OPENROUTER_SITE_URL?.trim()
    ? { "HTTP-Referer": process.env.OPENROUTER_SITE_URL.trim() }
    : {}),
  ...(process.env.OPENROUTER_SITE_NAME?.trim()
    ? { "X-OpenRouter-Title": process.env.OPENROUTER_SITE_NAME.trim() }
    : {}),
};

export const openRouterModel =
  process.env.OPENROUTER_MODEL?.trim() || FALLBACK_MODEL;
export const openRouterAudioModel =
  process.env.OPENROUTER_AUDIO_MODEL?.trim() || FALLBACK_AUDIO_MODEL;
export const openRouterAudioVoice =
  process.env.OPENROUTER_AUDIO_VOICE?.trim() || FALLBACK_AUDIO_VOICE;
export const openRouterAudioFormat =
  process.env.OPENROUTER_AUDIO_FORMAT?.trim() || FALLBACK_AUDIO_FORMAT;

export function getOpenRouterClient() {
  const apiKey = process.env.OPENROUTER_API_KEY?.trim();

  if (!apiKey) {
    throw new Error("OPENROUTER_API_KEY is not configured.");
  }

  return new OpenAI({
    baseURL: OPENROUTER_BASE_URL,
    apiKey,
    defaultHeaders: openRouterHeaders,
  });
}
