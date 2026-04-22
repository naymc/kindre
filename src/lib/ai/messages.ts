export type ChatRole = "user" | "assistant";

export type ChatHistoryItem = {
  role: ChatRole;
  content: string;
};

export type NormalizedChatRequest = {
  message: string;
  history: ChatHistoryItem[];
};

const DEFAULT_MAX_MESSAGE_LENGTH = 4_000;
const DEFAULT_MAX_HISTORY_ITEMS = 12;
const DEFAULT_MAX_HISTORY_CONTENT_LENGTH = 2_000;
const DEFAULT_MAX_TOTAL_HISTORY_LENGTH = 12_000;

type HistoryLimits = {
  maxItems: number;
  maxContentLength: number;
  maxTotalLength: number;
};

const DEFAULT_HISTORY_LIMITS: HistoryLimits = {
  maxItems: DEFAULT_MAX_HISTORY_ITEMS,
  maxContentLength: DEFAULT_MAX_HISTORY_CONTENT_LENGTH,
  maxTotalLength: DEFAULT_MAX_TOTAL_HISTORY_LENGTH,
};

type ValidationResult =
  | {
      ok: true;
      data: NormalizedChatRequest;
    }
  | {
      ok: false;
      error: string;
      status: number;
    };

type HistoryItemValidationResult =
  | {
      ok: true;
      data: ChatHistoryItem;
    }
  | {
      ok: false;
      error: string;
      status: number;
    };

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function normalizeHistoryItem(
  item: unknown,
  index: number,
  limits: HistoryLimits,
): HistoryItemValidationResult {
  if (!isRecord(item)) {
    return {
      ok: false,
      error: `history[${index}] must be an object.`,
      status: 400,
    };
  }

  const { role, content } = item;

  if (role !== "user" && role !== "assistant") {
    return {
      ok: false,
      error: `history[${index}].role must be "user" or "assistant".`,
      status: 400,
    };
  }

  if (typeof content !== "string") {
    return {
      ok: false,
      error: `history[${index}].content must be a string.`,
      status: 400,
    };
  }

  const normalizedContent = content.trim();

  if (!normalizedContent) {
    return {
      ok: false,
      error: `history[${index}].content must not be empty.`,
      status: 400,
    };
  }

  if (normalizedContent.length > limits.maxContentLength) {
    return {
      ok: false,
      error: `history[${index}].content is too long.`,
      status: 400,
    };
  }

  return {
    ok: true,
    data: {
      role,
      content: normalizedContent,
    },
  };
}

export function normalizeHistory(
  history: unknown,
  limits: Partial<HistoryLimits> = {},
):
  | {
      ok: true;
      data: ChatHistoryItem[];
    }
  | {
      ok: false;
      error: string;
      status: number;
    } {
  const resolvedLimits: HistoryLimits = {
    ...DEFAULT_HISTORY_LIMITS,
    ...limits,
  };

  if (history === undefined) {
    return {
      ok: true,
      data: [],
    };
  }

  if (!Array.isArray(history)) {
    return {
      ok: false,
      error: "history must be an array when provided.",
      status: 400,
    };
  }

  if (history.length > resolvedLimits.maxItems) {
    return {
      ok: false,
      error: "history has too many items.",
      status: 400,
    };
  }

  const normalizedHistory: ChatHistoryItem[] = [];
  let totalHistoryLength = 0;

  for (const [index, item] of history.entries()) {
    const normalizedItem = normalizeHistoryItem(item, index, resolvedLimits);

    if (!normalizedItem.ok) {
      return normalizedItem;
    }

    totalHistoryLength += normalizedItem.data.content.length;

    if (totalHistoryLength > resolvedLimits.maxTotalLength) {
      return {
        ok: false,
        error: "history content is too large.",
        status: 400,
      };
    }

    normalizedHistory.push(normalizedItem.data);
  }

  return {
    ok: true,
    data: normalizedHistory,
  };
}

export function normalizeChatRequest(body: unknown): ValidationResult {
  if (!isRecord(body)) {
    return {
      ok: false,
      error: "Request body must be a JSON object.",
      status: 400,
    };
  }

  const { message, history } = body;

  if (typeof message !== "string") {
    return {
      ok: false,
      error: "message must be a string.",
      status: 400,
    };
  }

  const normalizedMessage = message.trim();

  if (!normalizedMessage) {
    return {
      ok: false,
      error: "message must not be empty.",
      status: 400,
    };
  }

  if (normalizedMessage.length > DEFAULT_MAX_MESSAGE_LENGTH) {
    return {
      ok: false,
      error: "message is too long.",
      status: 400,
    };
  }

  const normalizedHistory = normalizeHistory(history);

  if (!normalizedHistory.ok) {
    return normalizedHistory;
  }

  return {
    ok: true,
    data: {
      message: normalizedMessage,
      history: normalizedHistory.data,
    },
  };
}
