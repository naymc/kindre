# study-companion-vn

Minimal local foundation for a serious study product with visual-novel aesthetics.

## Current scope

- Next.js with TypeScript, App Router, Tailwind CSS, ESLint, `src/`, and `@/*`
- OpenRouter-backed text chat and turn-based voice call routes using the `openai` SDK
- No database, auth, uploads, board logic, or other infrastructure yet

## Install dependencies

This repo is set up to use `pnpm`.

```bash
pnpm install
```

If `pnpm` is not globally available on your machine, a safe temporary Windows fallback is:

```bash
npm exec pnpm@latest -- install
```

## Run the dev server

```bash
pnpm dev
```

Temporary Windows fallback:

```bash
npm exec pnpm@latest -- dev
```

## Environment variables

Put local secrets and settings in `.env.local`.

```bash
OPENROUTER_API_KEY=
OPENROUTER_MODEL=openai/gpt-5.4-mini
OPENROUTER_AUDIO_MODEL=openai/gpt-audio-mini
OPENROUTER_SITE_URL=http://localhost:3000
OPENROUTER_SITE_NAME=Study Companion VN
OPENROUTER_AUDIO_VOICE=alloy
OPENROUTER_AUDIO_FORMAT=wav
```

Do not commit real secrets.

## Chat backend

The app exposes `POST /api/chat` and returns only the latest text reply.

## Voice call testing

1. Start the app locally.
2. Open the VN scene in a browser with microphone support.
3. Tap the phone button when the text input is empty.
4. Allow microphone permission.
5. Speak in short turns and wait for Frost's reply audio.

## Known limitations

- This first voice slice is HTTP turn-based, not realtime WebRTC.
- Audio playback is accumulated per assistant turn before playback starts.
- User voice history is kept in-memory on the client only.
- The capture loop uses short timed turns, so pauses and silence handling are intentionally simple.
