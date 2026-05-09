import dotenv from 'dotenv';
import { resolve } from 'path';

dotenv.config({ path: resolve(process.cwd(), '.env.local') });

import dbConnect from '../lib/mongodb';
import AIModel from '../models/AIModel';
import { DEFAULT_OPENAI_MODEL, OPENAI_ENV_API_KEY_REF } from '../lib/openai-runtime';

async function configureOpenAIModel() {
  try {
    if (!process.env.OPENAI_API_KEY?.trim()) {
      throw new Error('OPENAI_API_KEY .env.local içinde tanımlı değil.');
    }

    await dbConnect();

    await AIModel.updateMany({}, { isActive: false, status: 'inactive' });

    const model = await AIModel.findOneAndUpdate(
      { id: 'openai-gpt-5-5' },
      {
        id: 'openai-gpt-5-5',
        name: 'GPT-5.5 Veteriner AI',
        provider: 'OpenAI',
        type: 'multimodal',
        status: 'active',
        apiKey: OPENAI_ENV_API_KEY_REF,
        endpoint: 'https://api.openai.com/v1/chat/completions',
        model: DEFAULT_OPENAI_MODEL,
        maxTokens: 4000,
        temperature: 0.3,
        accuracy: 98,
        speed: 88,
        cost: 0.03,
        features: [
          'Türkçe veteriner analizleri',
          'Tedavi önerileri',
          'İlaç etkileşimleri',
          'Görüntü girdisi',
          'Gelişmiş akıl yürütme',
        ],
        lastTest: new Date().toLocaleString('tr-TR'),
        testResults: {
          accuracy: 98,
          responseTime: 2.2,
          reliability: 98,
        },
        isActive: true,
      },
      { returnDocument: 'after', upsert: true, runValidators: true }
    );

    console.log(`Aktif OpenAI modeli hazır: ${model.name} (${model.model})`);
    console.log('API anahtarı veritabanına yazılmadı; OPENAI_API_KEY env değişkeninden okunacak.');
    process.exit(0);
  } catch (error) {
    console.error('OpenAI modeli yapılandırılamadı:', error instanceof Error ? error.message : error);
    process.exit(1);
  }
}

configureOpenAIModel();
