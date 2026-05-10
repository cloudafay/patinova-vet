import { NextRequest, NextResponse } from 'next/server';
import {
  createOpenAIChatCompletionBody,
  DEFAULT_OPENAI_MODEL,
  isOpenAIVisionCapableModel,
  resolveOpenAIApiKey,
} from '../../../../lib/openai-runtime';

export async function POST(request: NextRequest) {
  try {
    const { messages, model, maxTokens, temperature, apiKey } = await request.json();
    const resolvedApiKey = resolveOpenAIApiKey(apiKey);
    
    console.log('OpenAI Vision API - Received request:');
    console.log('Model:', model);
    console.log('Messages count:', messages?.length);
    console.log('First message content types:', messages?.[0]?.content?.map((c: any) => c.type));
    console.log('Has image data:', messages?.[0]?.content?.some((c: any) => c.type === 'image_url'));

    if (!resolvedApiKey) {
      return NextResponse.json(
        { error: 'Please configure your OpenAI API key in AI Settings' },
        { status: 400 }
      );
    }

    if (!messages || !Array.isArray(messages)) {
      return NextResponse.json(
        { error: 'Messages array is required' },
        { status: 400 }
      );
    }

    const selectedModel = model || DEFAULT_OPENAI_MODEL;

    if (!isOpenAIVisionCapableModel(selectedModel)) {
      return NextResponse.json(
        { error: `Model ${selectedModel} does not support vision.` },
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
          model: selectedModel,
          messages: [
            {
              role: 'system',
              content: 'Tıbbi görüntü analizi konusunda uzman bir veteriner tıbbi AI asistanısın. Tüm yanıtlarını kesinlikle Türkçe ver. Tıbbi görüntüler için doğru, kanıta dayalı analiz sağla ve tıbbi kararlar için her zaman yetkili veteriner/sağlık profesyonellerine danışılmasını öner.'
            },
            ...messages
          ],
          maxTokens: maxTokens || 1000,
          temperature: temperature || 0.1,
          isVision: true,
        })
      ),
    });

    if (!response.ok) {
      let errorMessage = response.statusText;
      try {
        const errorData = await response.json();
        console.error('OpenAI Vision API error:', JSON.stringify(errorData, null, 2));
        errorMessage = errorData.error?.message || errorMessage;
      } catch (parseErr) {
        console.error('OpenAI Vision API error (non-JSON):', await response.text().catch(() => 'Could not read response'));
      }
      return NextResponse.json(
        { error: `OpenAI Vision API error: ${errorMessage}` },
        { status: response.status }
      );
    }

    const data = await response.json();
    const content = data.choices?.[0]?.message?.content;

    if (!content) {
      return NextResponse.json(
        { error: 'No response content from OpenAI Vision API' },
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
    console.error('OpenAI Vision API error:', error);
    return NextResponse.json(
      { error: `Internal server error: ${error instanceof Error ? error.message : 'Unknown error'}` },
      { status: 500 }
    );
  }
}
