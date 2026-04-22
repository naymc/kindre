"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import {
  audioBlobFromBase64Chunks,
  pcm16WavBlobFromBase64Chunks,
  stopAudioPlayback,
} from "@/lib/voice/audio";
import { encodeChunksToWavBlob } from "@/lib/voice/wav";

type CallState = "idle" | "connecting" | "listening" | "speaking" | "ended" | "error";
type CallHistoryItem = {
  role: "user" | "assistant";
  content: string;
};

type VoiceCallOptions = {
  initialHistory?: CallHistoryItem[];
  onAssistantReply?: (reply: string, history: CallHistoryItem[]) => void;
};

type SseEvent =
  | {
      event: "transcript_delta";
      data: {
        delta: string;
      };
    }
  | {
      event: "audio_delta";
      data: {
        delta: string;
      };
    }
  | {
      event: "done";
      data: {
        transcript?: string;
        audioFormat?: string;
        audioSampleRate?: string;
      };
    }
  | {
      event: "error";
      data: {
        message?: string;
      };
    };

const TURN_DURATION_MS = 3200;
const SILENCE_THRESHOLD = 0.012;
const CALL_HISTORY_LIMIT = 6;
const ENDED_RESET_DELAY_MS = 700;
const PLACEHOLDER_USER_TURN = "[Voice note]";
const DEFAULT_STREAM_AUDIO_SAMPLE_RATE = 24_000;

function createCallId() {
  if (
    typeof globalThis.crypto !== "undefined" &&
    typeof globalThis.crypto.randomUUID === "function"
  ) {
    return globalThis.crypto.randomUUID();
  }

  if (
    typeof globalThis.crypto !== "undefined" &&
    typeof globalThis.crypto.getRandomValues === "function"
  ) {
    const bytes = new Uint8Array(16);
    globalThis.crypto.getRandomValues(bytes);
    bytes[6] = (bytes[6] & 0x0f) | 0x40;
    bytes[8] = (bytes[8] & 0x3f) | 0x80;

    const hex = Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0"));

    return [
      hex.slice(0, 4).join(""),
      hex.slice(4, 6).join(""),
      hex.slice(6, 8).join(""),
      hex.slice(8, 10).join(""),
      hex.slice(10, 16).join(""),
    ].join("-");
  }

  return `call-${Date.now()}-${Math.random().toString(16).slice(2, 10)}`;
}

export function useVoiceCall(options: VoiceCallOptions = {}) {
  const [state, setState] = useState<CallState>("idle");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [liveTranscript, setLiveTranscript] = useState("");
  const [history, setHistory] = useState<CallHistoryItem[]>(() =>
    (options.initialHistory || []).slice(-CALL_HISTORY_LIMIT),
  );

  const stateRef = useRef<CallState>("idle");
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const sourceNodeRef = useRef<MediaStreamAudioSourceNode | null>(null);
  const processorNodeRef = useRef<ScriptProcessorNode | null>(null);
  const muteGainRef = useRef<GainNode | null>(null);
  const captureTimeoutRef = useRef<number | null>(null);
  const resetTimeoutRef = useRef<number | null>(null);
  const pendingRequestRef = useRef<AbortController | null>(null);
  const audioElementRef = useRef<HTMLAudioElement | null>(null);
  const audioUrlRef = useRef<string | null>(null);
  const audioChunksRef = useRef<Float32Array[]>([]);
  const sampleCountRef = useRef(0);
  const sampleEnergyRef = useRef(0);
  const turnInFlightRef = useRef(false);
  const callIdRef = useRef<string>("");
  const historyRef = useRef<CallHistoryItem[]>([]);
  const startListeningTurnRef = useRef<(() => Promise<void>) | null>(null);

  const setCallState = useCallback((nextState: CallState) => {
    stateRef.current = nextState;
    setState(nextState);
  }, []);

  useEffect(() => {
    historyRef.current = history;
  }, [history]);

  const clearCaptureTimeout = useCallback(() => {
    if (captureTimeoutRef.current !== null) {
      window.clearTimeout(captureTimeoutRef.current);
      captureTimeoutRef.current = null;
    }
  }, []);

  const clearResetTimeout = useCallback(() => {
    if (resetTimeoutRef.current !== null) {
      window.clearTimeout(resetTimeoutRef.current);
      resetTimeoutRef.current = null;
    }
  }, []);

  const disconnectProcessor = useCallback(() => {
    if (processorNodeRef.current) {
      processorNodeRef.current.onaudioprocess = null;
      processorNodeRef.current.disconnect();
      processorNodeRef.current = null;
    }
  }, []);

  const stopPlayback = useCallback(() => {
    stopAudioPlayback(audioElementRef.current, audioUrlRef.current);
    audioElementRef.current = null;
    audioUrlRef.current = null;
  }, []);

  const cleanupMedia = useCallback(async () => {
    clearCaptureTimeout();
    disconnectProcessor();

    if (sourceNodeRef.current) {
      sourceNodeRef.current.disconnect();
      sourceNodeRef.current = null;
    }

    if (muteGainRef.current) {
      muteGainRef.current.disconnect();
      muteGainRef.current = null;
    }

    if (mediaStreamRef.current) {
      for (const track of mediaStreamRef.current.getTracks()) {
        track.stop();
      }

      mediaStreamRef.current = null;
    }

    if (audioContextRef.current) {
      await audioContextRef.current.close().catch(() => undefined);
      audioContextRef.current = null;
    }
  }, [clearCaptureTimeout, disconnectProcessor]);

  const resetAudioChunkState = useCallback(() => {
    audioChunksRef.current = [];
    sampleCountRef.current = 0;
    sampleEnergyRef.current = 0;
  }, []);

  const resetToIdle = useCallback(() => {
    clearResetTimeout();
    setLiveTranscript("");
    setErrorMessage(null);
    setCallState("idle");
  }, [clearResetTimeout, setCallState]);

  const releaseCallResources = useCallback(async () => {
    pendingRequestRef.current?.abort();
    pendingRequestRef.current = null;
    turnInFlightRef.current = false;
    clearCaptureTimeout();
    stopPlayback();
    resetAudioChunkState();
    await cleanupMedia();
  }, [cleanupMedia, clearCaptureTimeout, resetAudioChunkState, stopPlayback]);

  const endCall = useCallback(async () => {
    if (stateRef.current === "idle") {
      return;
    }

    await releaseCallResources();
    setCallState("ended");
    clearResetTimeout();
    resetTimeoutRef.current = window.setTimeout(() => {
      resetToIdle();
    }, ENDED_RESET_DELAY_MS);
  }, [clearResetTimeout, releaseCallResources, resetToIdle, setCallState]);

  const failCall = useCallback(
    async (message: string) => {
      await releaseCallResources();
      setLiveTranscript("");
      setErrorMessage(message);
      setCallState("error");
    },
    [releaseCallResources, setCallState],
  );

  const playAssistantAudio = useCallback(
    async (audioBlob: Blob) => {
      stopPlayback();

      const audioUrl = URL.createObjectURL(audioBlob);
      const audioElement = new Audio(audioUrl);

      audioUrlRef.current = audioUrl;
      audioElementRef.current = audioElement;

      await new Promise<void>((resolve, reject) => {
        const handleEnded = () => {
          audioElement.removeEventListener("ended", handleEnded);
          audioElement.removeEventListener("error", handleError);
          resolve();
        };

        const handleError = () => {
          audioElement.removeEventListener("ended", handleEnded);
          audioElement.removeEventListener("error", handleError);
          reject(new Error("Playback failed."));
        };

        audioElement.addEventListener("ended", handleEnded);
        audioElement.addEventListener("error", handleError);
        void audioElement.play().catch(reject);
      }).finally(() => {
        stopPlayback();
      });
    },
    [stopPlayback],
  );

  const handleCompletedTurn = useCallback(
    async (
      assistantTranscript: string,
      audioChunks: string[],
      audioFormat?: string,
      audioSampleRate?: number,
    ) => {
      const normalizedAssistantTranscript =
        assistantTranscript.trim() || "I heard you. Let's keep going.";

      const nextHistory = [
        ...historyRef.current,
        { role: "user" as const, content: PLACEHOLDER_USER_TURN },
        { role: "assistant" as const, content: normalizedAssistantTranscript },
      ].slice(-CALL_HISTORY_LIMIT);

      setHistory(nextHistory);
      setLiveTranscript(normalizedAssistantTranscript);
      options.onAssistantReply?.(normalizedAssistantTranscript, nextHistory);

      const audioBlob =
        audioFormat === "pcm16"
          ? pcm16WavBlobFromBase64Chunks(
              audioChunks,
              audioSampleRate || DEFAULT_STREAM_AUDIO_SAMPLE_RATE,
            )
          : audioBlobFromBase64Chunks(audioChunks, "audio/wav");

      if (audioBlob) {
        setCallState("speaking");
        await playAssistantAudio(audioBlob);
      }

      const currentState = stateRef.current as CallState;

      if (
        currentState !== "idle" &&
        currentState !== "ended" &&
        currentState !== "error"
      ) {
        setCallState("listening");
      }
    },
    [options, playAssistantAudio, setCallState],
  );

  const parseSseEvent = useCallback((rawEvent: string): SseEvent | null => {
    const lines = rawEvent.split(/\r?\n/);
    let eventName = "";
    let dataPayload = "";

    for (const line of lines) {
      if (line.startsWith("event:")) {
        eventName = line.slice(6).trim();
      }

      if (line.startsWith("data:")) {
        dataPayload += line.slice(5).trim();
      }
    }

    if (!eventName || !dataPayload) {
      return null;
    }

    try {
      const parsed = JSON.parse(dataPayload) as Record<string, string>;

      if (
        eventName === "transcript_delta" ||
        eventName === "audio_delta" ||
        eventName === "done" ||
        eventName === "error"
      ) {
        return {
          event: eventName,
          data: parsed,
        } as SseEvent;
      }
    } catch {
      return null;
    }

    return null;
  }, []);

  const queueListeningTurn = useCallback(() => {
    if (stateRef.current !== "listening") {
      return;
    }

    window.setTimeout(() => {
      void startListeningTurnRef.current?.();
    }, 0);
  }, []);

  const startListeningTurn = useCallback(async () => {
    if (stateRef.current !== "listening" || turnInFlightRef.current) {
      return;
    }

    const audioContext = audioContextRef.current;
    const sourceNode = sourceNodeRef.current;
    const muteGain = muteGainRef.current;

    if (!audioContext || !sourceNode || !muteGain) {
      await failCall("Audio capture is not available.");
      return;
    }

    await audioContext.resume().catch(() => undefined);
    resetAudioChunkState();
    disconnectProcessor();

    const processor = audioContext.createScriptProcessor(4096, 1, 1);

    processor.onaudioprocess = (event) => {
      if (stateRef.current !== "listening" || turnInFlightRef.current) {
        return;
      }

      const inputData = event.inputBuffer.getChannelData(0);
      const chunk = new Float32Array(inputData);
      let chunkEnergy = 0;

      for (const sample of chunk) {
        chunkEnergy += sample * sample;
      }

      sampleCountRef.current += chunk.length;
      sampleEnergyRef.current += chunkEnergy;
      audioChunksRef.current.push(chunk);
    };

    sourceNode.connect(processor);
    processor.connect(muteGain);
    processorNodeRef.current = processor;

    clearCaptureTimeout();
    captureTimeoutRef.current = window.setTimeout(() => {
      void (async () => {
        if (stateRef.current !== "listening" || turnInFlightRef.current) {
          return;
        }

        turnInFlightRef.current = true;
        disconnectProcessor();

        const sampleCount = sampleCountRef.current;
        const sampleEnergy = sampleEnergyRef.current;
        const rms = sampleCount ? Math.sqrt(sampleEnergy / sampleCount) : 0;
        const chunks = [...audioChunksRef.current];

        resetAudioChunkState();

        if (!sampleCount || rms < SILENCE_THRESHOLD) {
          turnInFlightRef.current = false;
          queueListeningTurn();
          return;
        }

        const wavBlob = encodeChunksToWavBlob(chunks, audioContext.sampleRate);
        const formData = new FormData();

        formData.append("audio", wavBlob, "turn.wav");
        formData.append(
          "history",
          JSON.stringify(historyRef.current.slice(-CALL_HISTORY_LIMIT)),
        );
        formData.append("callId", callIdRef.current);
        formData.append("mode", "voice");

        const abortController = new AbortController();
        pendingRequestRef.current = abortController;

        try {
          const response = await fetch("/api/call/turn", {
            method: "POST",
            body: formData,
            signal: abortController.signal,
          });

          if (!response.ok) {
            let message = "Unable to start the voice turn.";

            try {
              const payload = (await response.json()) as { error?: string };
              message = payload.error || message;
            } catch {
              // Keep fallback message.
            }

            throw new Error(message);
          }

          const reader = response.body?.getReader();

          if (!reader) {
            throw new Error("Voice stream is unavailable.");
          }

          const decoder = new TextDecoder();
          let buffer = "";
          let assistantTranscript = "";
          const audioChunksFromServer: string[] = [];
          let responseAudioFormat = "pcm16";
          let responseAudioSampleRate = DEFAULT_STREAM_AUDIO_SAMPLE_RATE;

          while (true) {
            const { done, value } = await reader.read();

            if (done) {
              break;
            }

            buffer += decoder.decode(value, { stream: true });

            let boundaryIndex = buffer.indexOf("\n\n");

            while (boundaryIndex !== -1) {
              const rawEvent = buffer.slice(0, boundaryIndex);
              buffer = buffer.slice(boundaryIndex + 2);
              boundaryIndex = buffer.indexOf("\n\n");

              const parsedEvent = parseSseEvent(rawEvent);

              if (!parsedEvent) {
                continue;
              }

              if (parsedEvent.event === "transcript_delta") {
                if (stateRef.current === "listening") {
                  setCallState("speaking");
                }

                assistantTranscript += parsedEvent.data.delta || "";
                setLiveTranscript(assistantTranscript);
              }

              if (parsedEvent.event === "audio_delta") {
                if (stateRef.current === "listening") {
                  setCallState("speaking");
                }

                if (parsedEvent.data.delta) {
                  audioChunksFromServer.push(parsedEvent.data.delta);
                }
              }

              if (parsedEvent.event === "error") {
                throw new Error(
                  parsedEvent.data.message || "Voice stream failed.",
                );
              }

              if (parsedEvent.event === "done") {
                const finalTranscript =
                  parsedEvent.data.transcript?.trim() || assistantTranscript;
                const parsedSampleRate = Number(
                  parsedEvent.data.audioSampleRate || DEFAULT_STREAM_AUDIO_SAMPLE_RATE,
                );

                responseAudioFormat =
                  parsedEvent.data.audioFormat?.trim() || responseAudioFormat;
                responseAudioSampleRate = Number.isFinite(parsedSampleRate)
                  ? parsedSampleRate
                  : DEFAULT_STREAM_AUDIO_SAMPLE_RATE;

                await handleCompletedTurn(
                  finalTranscript,
                  audioChunksFromServer,
                  responseAudioFormat,
                  responseAudioSampleRate,
                );
              }
            }
          }

        } catch (error) {
          if (abortController.signal.aborted) {
            return;
          }

          await failCall(
            error instanceof Error
              ? error.message
              : "The call ended unexpectedly.",
          );
          return;
        } finally {
          pendingRequestRef.current = null;
          turnInFlightRef.current = false;
        }

        if (stateRef.current === "listening") {
          queueListeningTurn();
        }
      })();
    }, TURN_DURATION_MS);
  }, [
    clearCaptureTimeout,
    disconnectProcessor,
    failCall,
    handleCompletedTurn,
    parseSseEvent,
    queueListeningTurn,
    resetAudioChunkState,
    setCallState,
  ]);

  useEffect(() => {
    startListeningTurnRef.current = startListeningTurn;
  }, [startListeningTurn]);

  const startCall = useCallback(async () => {
    if (!["idle", "ended", "error"].includes(stateRef.current)) {
      return;
    }

    clearResetTimeout();
    setErrorMessage(null);
    setLiveTranscript("");
    callIdRef.current = createCallId();
    setCallState("connecting");

    try {
      if (typeof window === "undefined" || typeof navigator === "undefined") {
        throw new Error("Microphone access is only available in a browser.");
      }

      if (!window.isSecureContext) {
        throw new Error(
          "Microphone access requires a secure browser context. Use localhost on this machine or HTTPS.",
        );
      }

      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        throw new Error(
          "This browser or preview does not expose microphone capture. Try Chrome or Edge in a normal tab.",
        );
      }

      const mediaStream = await navigator.mediaDevices.getUserMedia({
        audio: true,
      });

      if (!mediaStream.getAudioTracks().length) {
        throw new Error("No microphone is available.");
      }

      const AudioContextConstructor =
        window.AudioContext || (window as typeof window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;

      if (!AudioContextConstructor) {
        throw new Error("Audio context is not available in this browser.");
      }

      const audioContext = new AudioContextConstructor();
      const sourceNode = audioContext.createMediaStreamSource(mediaStream);
      const muteGain = audioContext.createGain();
      muteGain.gain.value = 0;
      muteGain.connect(audioContext.destination);

      mediaStreamRef.current = mediaStream;
      audioContextRef.current = audioContext;
      sourceNodeRef.current = sourceNode;
      muteGainRef.current = muteGain;

      setCallState("listening");
      await startListeningTurn();
    } catch (error) {
      const message =
        error instanceof DOMException && error.name === "NotAllowedError"
          ? "Microphone permission was denied."
          : error instanceof Error
            ? error.message
            : "Unable to start the call.";

      await failCall(message);
    }
  }, [clearResetTimeout, failCall, setCallState, startListeningTurn]);

  useEffect(() => {
    return () => {
      void releaseCallResources();
      clearResetTimeout();
    };
  }, [clearResetTimeout, releaseCallResources]);

  const statusText = useMemo(() => {
    switch (state) {
      case "connecting":
        return "Connecting...";
      case "listening":
        return "Listening...";
      case "speaking":
        return "Speaking...";
      case "ended":
        return "Call ended";
      case "error":
        return "Error";
      default:
        return "Idle";
    }
  }, [state]);

  return {
    state,
    errorMessage,
    liveTranscript,
    statusText,
    isActive: state !== "idle",
    history,
    startCall,
    endCall,
  };
}
