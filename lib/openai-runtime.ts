export const OPENAI_ENV_API_KEY_REF = 'env:OPENAI_API_KEY';
export const DEFAULT_OPENAI_MODEL = 'gpt-5.5';
export const OPENAI_VISION_MODELS = [
  'gpt-5.5',
  'gpt-5.4',
  'gpt-5.4-mini',
  'gpt-5',
  'gpt-4.1',
  'gpt-4.1-mini',
  'gpt-4o',
  'gpt-4o-mini',
  'gpt-4-turbo',
  'gpt-4-vision-preview',
];

type ChatMessage = {
  role: 'system' | 'user' | 'assistant' | 'developer';
  content: unknown;
};

export function resolveOpenAIApiKey(apiKey?: string | null): string {
  const trimmedApiKey = apiKey?.trim();

  if (
    trimmedApiKey &&
    trimmedApiKey !== 'sk-...' &&
    trimmedApiKey !== OPENAI_ENV_API_KEY_REF &&
    !trimmedApiKey.toLowerCase().startsWith('<!doctype') &&
    !trimmedApiKey.toLowerCase().startsWith('<html')
  ) {
    return trimmedApiKey;
  }

  return process.env.OPENAI_API_KEY?.trim() || '';
}

export function createOpenAIChatCompletionBody({
  model,
  messages,
  maxTokens,
  temperature,
}: {
  model?: string;
  messages: ChatMessage[];
  maxTokens?: number;
  temperature?: number;
}): Record<string, unknown> {
  const selectedModel = model?.trim() || DEFAULT_OPENAI_MODEL;
  const outputLimit = maxTokens || 4000;
  const body: Record<string, unknown> = {
    model: selectedModel,
    messages,
  };

  if (usesCompletionTokenLimit(selectedModel)) {
    body.max_completion_tokens = outputLimit;
    body.reasoning_effort = outputLimit < 256 ? 'none' : 'medium';
    return body;
  }

  body.max_tokens = outputLimit;
  body.temperature = temperature ?? 0.3;
  body.top_p = 1;
  body.frequency_penalty = 0;
  body.presence_penalty = 0;

  return body;
}

export function isOpenAIVisionCapableModel(model?: string): boolean {
  const selectedModel = model?.trim();

  if (!selectedModel) {
    return false;
  }

  return OPENAI_VISION_MODELS.includes(selectedModel);
}

function usesCompletionTokenLimit(model: string): boolean {
  return model.startsWith('gpt-5') || model.startsWith('o');
}
