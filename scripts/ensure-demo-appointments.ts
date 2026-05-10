import { config } from 'dotenv';
import { resolve } from 'path';
import mongoose from 'mongoose';
import dbConnect from '../lib/mongodb';
import Appointment from '../models/Appointment';

config({ path: resolve(process.cwd(), '.env.local') });

const day = 24 * 60 * 60 * 1000;

const appointmentDate = (offset: number) => {
  const date = new Date(Date.now() + offset * day);
  date.setHours(12, 0, 0, 0);
  return date;
};

const demoAppointments = [
  {
    petId: 'PET-0001',
    petName: 'Karamel',
    petSpecies: 'Köpek',
    petBreed: 'Golden Retriever',
    ownerName: 'Ahmet Yılmaz',
    ownerEmail: 'ahmet.yilmaz@email.com',
    ownerPhone: '+90-532-111-0101',
    vetName: 'Dr. Aylin Öztürk',
    vetEmail: 'vet@patinova.vet',
    appointmentDate: appointmentDate(0),
    appointmentTime: '09:00',
    appointmentType: 'checkup' as const,
    status: 'confirmed' as const,
    reason: 'Demo randevu - yıllık sağlık kontrolü',
    notes: 'Yıllık sağlık kontrolü ve aşı güncellemesi',
    symptoms: ['Rutin kontrol'],
    weight: 32,
    temperature: 38.5,
  },
  {
    petId: 'PET-0002',
    petName: 'Pamuk',
    petSpecies: 'Kedi',
    petBreed: 'İran Kedisi',
    ownerName: 'Elif Kaya',
    ownerEmail: 'elif.kaya@email.com',
    ownerPhone: '+90-535-222-0201',
    vetName: 'Dr. Aylin Öztürk',
    vetEmail: 'vet@patinova.vet',
    appointmentDate: appointmentDate(0),
    appointmentTime: '10:30',
    appointmentType: 'follow-up' as const,
    status: 'confirmed' as const,
    reason: 'Demo randevu - takip muayenesi',
    notes: 'Böbrek fonksiyonu takibi, kan tahlili değerlendirmesi',
    symptoms: ['Artan susuzluk', 'Sık idrara çıkma'],
    diagnosis: 'Kronik Böbrek Hastalığı Evre 1',
    treatment: 'Böbrek diyetine devam, su alımını izle',
  },
  {
    petId: 'PET-0003',
    petName: 'Boncuk',
    petSpecies: 'Köpek',
    petBreed: 'Labrador Retriever',
    ownerName: 'Mehmet Demir',
    ownerEmail: 'mehmet.demir@email.com',
    ownerPhone: '+90-542-333-0301',
    vetName: 'Dr. Aylin Öztürk',
    vetEmail: 'vet@patinova.vet',
    appointmentDate: appointmentDate(1),
    appointmentTime: '14:00',
    appointmentType: 'dental' as const,
    status: 'scheduled' as const,
    reason: 'Demo randevu - diş temizliği',
    notes: 'Diş temizliği prosedürü',
    symptoms: ['Ağız kokusu', 'Diş taşı birikimi'],
  },
  {
    petId: 'PET-0004',
    petName: 'Tekir',
    petSpecies: 'Kedi',
    petBreed: 'Maine Coon',
    ownerName: 'Ayşe Çelik',
    ownerEmail: 'ayse.celik@email.com',
    ownerPhone: '+90-555-444-0401',
    vetName: 'Dr. Aylin Öztürk',
    vetEmail: 'vet@patinova.vet',
    appointmentDate: appointmentDate(1),
    appointmentTime: '11:00',
    appointmentType: 'surgery' as const,
    status: 'scheduled' as const,
    reason: 'Demo randevu - kısırlaştırma',
    notes: 'Kısırlaştırma ameliyatı - aç kalması gerekiyor',
    symptoms: [],
  },
  {
    petId: 'PET-0005',
    petName: 'Çiko',
    petSpecies: 'Kuş',
    petBreed: 'Afrika Gri Papağanı',
    ownerName: 'Mustafa Arslan',
    ownerEmail: 'mustafa.arslan@email.com',
    ownerPhone: '+90-538-555-0501',
    vetName: 'Dr. Aylin Öztürk',
    vetEmail: 'vet@patinova.vet',
    appointmentDate: appointmentDate(2),
    appointmentTime: '16:00',
    appointmentType: 'consultation' as const,
    status: 'scheduled' as const,
    reason: 'Demo randevu - davranış değerlendirmesi',
    notes: 'Tüy ve davranış değerlendirmesi',
    symptoms: ['Tüy yolma kontrolü'],
  },
];

async function ensureDemoAppointments() {
  await dbConnect();

  for (const appointment of demoAppointments) {
    await Appointment.findOneAndUpdate(
      {
        petId: appointment.petId,
        reason: appointment.reason,
      },
      appointment,
      {
        returnDocument: 'after',
        setDefaultsOnInsert: true,
        upsert: true,
      }
    );
  }

  const count = await Appointment.countDocuments({
    reason: { $in: demoAppointments.map((appointment) => appointment.reason) },
  });

  console.log(`${count} demo randevu hazır.`);
}

ensureDemoAppointments()
  .catch((error) => {
    console.error('Demo randevular oluşturulamadı:', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await mongoose.connection.close();
  });
