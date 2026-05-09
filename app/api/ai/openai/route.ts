import { NextRequest, NextResponse } from 'next/server';
import {
  createOpenAIChatCompletionBody,
  DEFAULT_OPENAI_MODEL,
  resolveOpenAIApiKey,
} from '../../../../lib/openai-runtime';

export async function POST(request: NextRequest) {
  try {
    const { prompt, model, maxTokens, temperature, apiKey } = await request.json();
    const resolvedApiKey = resolveOpenAIApiKey(apiKey);

    if (!resolvedApiKey) {
      return NextResponse.json(
        { error: 'Please configure your OpenAI API key in AI Settings' },
        { status: 400 }
      );
    }

    if (!prompt) {
      return NextResponse.json(
        { error: 'Prompt is required' },
        { status: 400 }
      );
    }

    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${resolvedApiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(
        createOpenAIChatCompletionBody({
          model: model || DEFAULT_OPENAI_MODEL,
          messages: [
            {
              role: 'system',
              content: 'Bir veteriner tıbbi AI asistanısın. Tüm yanıtlarını kesinlikle Türkçe ver. Doğru, kanıta dayalı tıbbi bilgi sağla ve tıbbi kararlar için her zaman yetkili veteriner/sağlık profesyonellerine danışılmasını öner.'
            },
            {
              role: 'user',
              content: prompt
            }
          ],
          maxTokens: maxTokens || 1000,
          temperature: temperature || 0.3,
        })
      ),
    });

    if (!response.ok) {
      const errorData = await response.json();
      return NextResponse.json(
        { error: `OpenAI API error: ${errorData.error?.message || response.statusText}` },
        { status: response.status }
      );
    }

    const data = await response.json();
    const content = data.choices?.[0]?.message?.content;

    if (!content) {
      return NextResponse.json(
        { error: 'No response content from OpenAI' },
        { status: 500 }
      );
    }

    return NextResponse.json({
      content,
      model: data.model,
      usage: data.usage,
      finish_reason: data.choices?.[0]?.finish_reason
    });

  } catch (error) {
    console.error('OpenAI API error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
