import dotenv from 'dotenv';
import { resolve } from 'path';

dotenv.config({ path: resolve(process.cwd(), '.env.local') });

import dbConnect from '../lib/mongodb';
import Settings from '../models/Settings';

async function localizeExistingSettings() {
  try {
    await dbConnect();

    const settings = await Settings.findOneAndUpdate(
      {},
      {
        $set: {
          systemTitle: 'PatiNova Vet',
          systemDescription: 'Klinik Yönetim Sistemi',
          language: 'tr',
          currency: 'TRY',
          timezone: 'Europe/Istanbul',
          dateFormat: 'DD.MM.YYYY',
          timeFormat: '24h',
        },
      },
      { upsert: true, returnDocument: 'after' }
    );

    console.log(`Ayarlar Türkçeleştirildi: ${settings.systemTitle} - ${settings.systemDescription}`);
    process.exit(0);
  } catch (error) {
    console.error('Ayarlar Türkçeleştirilemedi:', error instanceof Error ? error.message : error);
    process.exit(1);
  }
}

localizeExistingSettings();
