import { NextRequest, NextResponse } from 'next/server';
import {
  createOpenAIChatCompletionBody,
  DEFAULT_OPENAI_MODEL,
  isOpenAIVisionCapableModel,
  resolveOpenAIApiKey,
} from '../../../../lib/openai-runtime';
import { createAIProviderFallback, readProviderError } from '../../../../lib/ai-provider-fallback';

const VISION_SYSTEM_PROMPT =
  'Tıbbi görüntü analizi konusunda uzman bir veteriner tıbbi AI asistanısın. Tüm yanıtlarını kesinlikle Türkçe ver. Tıbbi görüntüler için doğru, kanıta dayalı analiz sağla ve tıbbi kararlar için her zaman yetkili veteriner/sağlık profesyonellerine danışılmasını öner.';

type OpenAIChatMessage = {
  role?: string;
  content?: unknown;
};

export async function POST(request: NextRequest) {
  try {
    const { messages, model, maxTokens, temperature, apiKey } = await request.json();
    const resolvedApiKey = resolveOpenAIApiKey(apiKey);
    const selectedModel = model || DEFAULT_OPENAI_MODEL;

    console.log('OpenAI Vision API request:', {
      model: selectedModel,
      messagesCount: Array.isArray(messages) ? messages.length : 0,
      hasImage: Array.isArray(messages) ? hasImageInput(messages) : false,
    });

    if (!resolvedApiKey) {
      return NextResponse.json(createAIProviderFallback({
        provider: 'OpenAI Vision',
        model: selectedModel,
        reason: 'OPENAI_API_KEY yapılandırılmamış.',
        vision: true,
      }));
    }

    if (!messages || !Array.isArray(messages)) {
      return NextResponse.json(
        { error: 'Messages array is required' },
        { status: 400 }
      );
    }

    if (!hasImageInput(messages)) {
      return NextResponse.json(
        { error: 'At least one image input is required' },
        { status: 400 }
      );
    }

    if (!isOpenAIVisionCapableModel(selectedModel)) {
      return NextResponse.json(createAIProviderFallback({
        provider: 'OpenAI Vision',
        model: selectedModel,
        reason: `Model ${selectedModel} görüntü analizini desteklemiyor.`,
        vision: true,
      }));
    }

    const outputLimit = maxTokens || 1000;
    let lastProviderError = '';

    const responsesResult = await callOpenAIResponses({
      apiKey: resolvedApiKey,
      model: selectedModel,
      messages,
      maxTokens: outputLimit,
      temperature: temperature ?? 0.1,
    });

    if (responsesResult.content) {
      return NextResponse.json(responsesResult);
    }

    lastProviderError = responsesResult.error || 'Responses API yanıtında içerik yok.';
    console.log('OpenAI Responses vision failed, trying Chat Completions fallback:', lastProviderError);

    const chatResult = await callOpenAIChatCompletions({
      apiKey: resolvedApiKey,
      model: selectedModel,
      messages,
      maxTokens: outputLimit,
      temperature: temperature ?? 0.1,
    });

    if (chatResult.content) {
      return NextResponse.json(chatResult);
    }

    lastProviderError = [
      lastProviderError,
      chatResult.error || 'Chat Completions yanıtında içerik yok.',
    ].filter(Boolean).join(' | ');

    console.log('OpenAI Vision upstream failed, returning fallback:', lastProviderError);
    return NextResponse.json(createAIProviderFallback({
      provider: 'OpenAI Vision',
      model: selectedModel,
      reason: lastProviderError,
      vision: true,
    }));

  } catch (error) {
    console.error('OpenAI Vision API error:', error);
    return NextResponse.json(createAIProviderFallback({
      provider: 'OpenAI Vision',
      model: DEFAULT_OPENAI_MODEL,
      reason: error instanceof Error ? error.message : 'Bilinmeyen hata',
      vision: true,
    }));
  }
}

async function callOpenAIResponses({
  apiKey,
  model,
  messages,
  maxTokens,
  temperature,
}: {
  apiKey: string;
  model: string;
  messages: OpenAIChatMessage[];
  maxTokens: number;
  temperature: number;
}) {
  const response = await fetchWithRetry('https://api.openai.com/v1/responses', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(createOpenAIResponsesVisionBody({ model, messages, maxTokens, temperature })),
  });

  if (!response.ok) {
    return { error: await readProviderError(response) };
  }

  const data = await response.json();
  const content = extractOpenAIResponsesContent(data);

  if (!content) {
    const responseError = data.error?.message || data.incomplete_details?.reason;
    return { error: responseError || 'OpenAI Responses yanıtında içerik bulunamadı.' };
  }

  return {
    content,
    model: data.model || model,
    usage: data.usage,
    finish_reason: data.incomplete_details?.reason || data.status || 'completed',
  };
}

async function callOpenAIChatCompletions({
  apiKey,
  model,
  messages,
  maxTokens,
  temperature,
}: {
  apiKey: string;
  model: string;
  messages: OpenAIChatMessage[];
  maxTokens: number;
  temperature: number;
}) {
  const response = await fetchWithRetry('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(
      createOpenAIChatCompletionBody({
        model,
        messages: [
          {
            role: 'system',
            content: VISION_SYSTEM_PROMPT,
          },
          ...(messages as any),
        ],
        maxTokens,
        temperature,
      })
    ),
  });

  if (!response.ok) {
    return { error: await readProviderError(response) };
  }

  const data = await response.json();
  const content = data.choices?.[0]?.message?.content;

  if (!content) {
    return { error: 'OpenAI Chat Completions yanıtında içerik bulunamadı.' };
  }

  return {
    content,
    model: data.model || model,
    usage: data.usage,
    finish_reason: data.choices?.[0]?.finish_reason,
  };
}

function createOpenAIResponsesVisionBody({
  model,
  messages,
  maxTokens,
  temperature,
}: {
  model: string;
  messages: OpenAIChatMessage[];
  maxTokens: number;
  temperature: number;
}) {
  const body: Record<string, unknown> = {
    model,
    instructions: VISION_SYSTEM_PROMPT,
    input: messages.map(toResponsesInputMessage),
    max_output_tokens: maxTokens,
    store: false,
  };

  if (usesReasoningControls(model)) {
    body.reasoning = { effort: 'medium' };
    return body;
  }

  body.temperature = temperature;
  return body;
}

function toResponsesInputMessage(message: OpenAIChatMessage) {
  const role = normalizeRole(message.role);

  if (typeof message.content === 'string') {
    return { role, content: message.content };
  }

  if (!Array.isArray(message.content)) {
    return { role, content: String(message.content ?? '') };
  }

  const content = message.content
    .map(toResponsesContentItem)
    .filter((item): item is Record<string, unknown> => Boolean(item));

  return { role, content };
}

function toResponsesContentItem(item: any): Record<string, unknown> | null {
  if (!item || typeof item !== 'object') {
    return null;
  }

  if (item.type === 'text' || item.type === 'input_text') {
    return {
      type: 'input_text',
      text: String(item.text ?? ''),
    };
  }

  if (item.type === 'image_url') {
    const imageUrl = typeof item.image_url === 'string'
      ? item.image_url
      : item.image_url?.url;

    if (!imageUrl) {
      return null;
    }

    return {
      type: 'input_image',
      image_url: imageUrl,
      detail: normalizeImageDetail(item.image_url?.detail),
    };
  }

  if (item.type === 'input_image') {
    const imageInput: Record<string, unknown> = {
      type: 'input_image',
      detail: normalizeImageDetail(item.detail),
    };

    if (item.image_url) {
      imageInput.image_url = item.image_url;
    }

    if (item.file_id) {
      imageInput.file_id = item.file_id;
    }

    return imageInput;
  }

  return null;
}

function hasImageInput(messages: OpenAIChatMessage[]) {
  return messages.some((message) => (
    Array.isArray(message.content) &&
    message.content.some((item: any) => (
      item?.type === 'image_url' ||
      item?.type === 'input_image'
    ))
  ));
}

function extractOpenAIResponsesContent(data: any) {
  if (typeof data.output_text === 'string' && data.output_text.trim()) {
    return data.output_text.trim();
  }

  const outputText = data.output
    ?.flatMap((item: any) => item.content || [])
    ?.filter((contentItem: any) => contentItem.type === 'output_text' && contentItem.text)
    ?.map((contentItem: any) => contentItem.text)
    ?.join('\n')
    ?.trim();

  return outputText || '';
}

function normalizeRole(role?: string) {
  return ['user', 'assistant', 'system', 'developer'].includes(role || '')
    ? role!
    : 'user';
}

function normalizeImageDetail(detail?: string) {
  return ['low', 'high', 'auto'].includes(detail || '') ? detail! : 'auto';
}

function usesReasoningControls(model: string) {
  return model.startsWith('gpt-5') || model.startsWith('o');
}

async function fetchWithRetry(url: string, init: RequestInit, attempts = 2) {
  let response: Response | null = null;

  for (let attempt = 0; attempt < attempts; attempt++) {
    response = await fetch(url, init);
    if (response.ok || response.status < 500 || attempt === attempts - 1) {
      return response;
    }
    await new Promise((resolve) => setTimeout(resolve, 600 * (attempt + 1)));
  }

  return response!;
}
