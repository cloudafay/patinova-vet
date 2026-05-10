// Load environment variables FIRST before any other imports
import { config } from 'dotenv';
import { resolve } from 'path';
config({ path: resolve(process.cwd(), '.env.local') });

// Debug: Verify MONGODB_URI is loaded
console.log('MONGODB_URI:', process.env.MONGODB_URI ? '✓ Loaded' : '✗ Not found');

import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import User from '../models/User';
import Pet from '../models/Pet';
import Owner from '../models/Owner';
import Appointment from '../models/Appointment';
import Report from '../models/Report';
import dbConnect from '../lib/mongodb';

async function seedDatabase() {
  try {
    await dbConnect();
    console.log('MongoDB bağlantısı başarılı');

    // Clear existing data (but keep users - we'll check and create if needed)
    await Owner.deleteMany({});
    await Pet.deleteMany({});
    await Appointment.deleteMany({});
    await Report.deleteMany({});
    console.log('Mevcut veriler temizlendi (kullanıcılar korundu)');

    // Create sample owners
    const owners = [
      {
        ownerId: 'OWN-0001',
        firstName: 'Ahmet',
        lastName: 'Yılmaz',
        email: 'ahmet.yilmaz@email.com',
        phone: '+90-532-111-0101',
        address: 'Atatürk Cad. No:45',
        city: 'İstanbul',
        state: 'Kadıköy',
        zipCode: '34710',
        preferredContactMethod: 'phone' as const,
        status: 'active' as const
      },
      {
        ownerId: 'OWN-0002',
        firstName: 'Elif',
        lastName: 'Kaya',
        email: 'elif.kaya@email.com',
        phone: '+90-535-222-0201',
        address: 'Cumhuriyet Mah. Lale Sok. No:12',
        city: 'Ankara',
        state: 'Çankaya',
        zipCode: '06420',
        preferredContactMethod: 'email' as const,
        status: 'active' as const
      },
      {
        ownerId: 'OWN-0003',
        firstName: 'Mehmet',
        lastName: 'Demir',
        email: 'mehmet.demir@email.com',
        phone: '+90-542-333-0301',
        address: 'Bağdat Cad. No:78',
        city: 'İstanbul',
        state: 'Maltepe',
        zipCode: '34846',
        preferredContactMethod: 'phone' as const,
        emergencyContact: {
          name: 'Zeynep Demir',
          phone: '+90-542-333-0302',
          relationship: 'Eş'
        },
        status: 'active' as const
      },
      {
        ownerId: 'OWN-0004',
        firstName: 'Ayşe',
        lastName: 'Çelik',
        email: 'ayse.celik@email.com',
        phone: '+90-555-444-0401',
        address: 'İnönü Cad. No:23/A',
        city: 'İzmir',
        state: 'Karşıyaka',
        zipCode: '35550',
        preferredContactMethod: 'sms' as const,
        status: 'active' as const
      },
      {
        ownerId: 'OWN-0005',
        firstName: 'Mustafa',
        lastName: 'Arslan',
        email: 'mustafa.arslan@email.com',
        phone: '+90-538-555-0501',
        address: 'Gazi Paşa Bulvarı No:56',
        city: 'Antalya',
        state: 'Muratpaşa',
        zipCode: '07040',
        preferredContactMethod: 'email' as const,
        status: 'active' as const
      }
    ];

    await Owner.insertMany(owners);
    console.log(`${owners.length} sahip oluşturuldu`);

    // Hash password for all users
    const defaultPassword = 'password123';
    const hashedPassword = await bcrypt.hash(defaultPassword, 12);

    // Create users for each role if they don't exist
    const usersToCreate = [
      {
        email: 'vet@patinova.vet',
        name: 'Dr. Aylin Öztürk',
        password: hashedPassword,
        role: 'veterinarian' as const,
        specialization: 'Küçük Hayvanlar',
        licenseNumber: 'VET-2024-001',
      },
      {
        email: 'admin@patinova.vet',
        name: 'Yönetici Kullanıcı',
        password: hashedPassword,
        role: 'admin' as const,
      },
      {
        email: 'staff@patinova.vet',
        name: 'Personel Üyesi',
        password: hashedPassword,
        role: 'staff' as const,
      },
      {
        email: 'receptionist@patinova.vet',
        name: 'Resepsiyonist',
        password: hashedPassword,
        role: 'receptionist' as const,
      },
    ];

    let usersCreated = 0;
    for (const userData of usersToCreate) {
      const existingUser = await User.findOne({ email: userData.email });
      if (!existingUser) {
        const user = new User(userData);
        await user.save();
        usersCreated++;
        console.log(`${userData.role} kullanıcısı oluşturuldu: ${userData.email}`);
      } else {
        console.log(`${userData.role} kullanıcısı zaten mevcut: ${userData.email}`);
      }
    }

    if (usersCreated > 0) {
      console.log(`\n✅ ${usersCreated} yeni kullanıcı oluşturuldu`);
    } else {
      console.log(`\n✅ Tüm kullanıcılar zaten mevcut`);
    }
    
    console.log(`\n📋 Tüm roller için giriş bilgileri:`);
    console.log(`   E-posta: [rol]@patinova.vet (örn. vet@patinova.vet, admin@patinova.vet)`);
    console.log(`   Şifre: ${defaultPassword}\n`);

    // Create sample pets
    const pets = [
      {
        petId: 'PET-0001',
        name: 'Karamel',
        species: 'dog' as const,
        breed: 'Golden Retriever',
        dateOfBirth: new Date('2020-03-15'),
        gender: 'male' as const,
        weight: 32,
        weightUnit: 'kg' as const,
        color: 'Altın Sarısı',
        microchipNumber: 'CHIP-001-2024',
        ownerName: 'Ahmet Yılmaz',
        ownerEmail: 'ahmet.yilmaz@email.com',
        ownerPhone: '+90-532-111-0101',
        ownerAddress: 'Atatürk Cad. No:45, Kadıköy, İstanbul',
        medicalHistory: ['Kalça Displazisi', 'Alerjiler'],
        allergies: ['Tavuk'],
        currentMedications: ['Glukozamin', 'Omega-3'],
        vaccinations: [
          { name: 'Kuduz', date: new Date('2023-06-15'), nextDueDate: new Date('2024-06-15') },
          { name: 'Karma Aşı (DHPP)', date: new Date('2023-06-15'), nextDueDate: new Date('2024-06-15') }
        ],
        spayedNeutered: true,
        assignedVet: 'Dr. Aylin Öztürk',
        status: 'active' as const
      },
      {
        petId: 'PET-0002',
        name: 'Pamuk',
        species: 'cat' as const,
        breed: 'İran Kedisi',
        dateOfBirth: new Date('2021-07-22'),
        gender: 'female' as const,
        weight: 4.5,
        weightUnit: 'kg' as const,
        color: 'Beyaz',
        microchipNumber: 'CHIP-002-2024',
        ownerName: 'Elif Kaya',
        ownerEmail: 'elif.kaya@email.com',
        ownerPhone: '+90-535-222-0201',
        ownerAddress: 'Cumhuriyet Mah. Lale Sok. No:12, Çankaya, Ankara',
        medicalHistory: ['Böbrek Hastalığı - Evre 1'],
        allergies: [],
        currentMedications: ['Böbrek Destek Takviyesi'],
        vaccinations: [
          { name: 'Kuduz', date: new Date('2023-08-10'), nextDueDate: new Date('2024-08-10') },
          { name: 'Kedi Karma (FVRCP)', date: new Date('2023-08-10'), nextDueDate: new Date('2024-08-10') }
        ],
        spayedNeutered: true,
        assignedVet: 'Dr. Aylin Öztürk',
        status: 'active' as const
      },
      {
        petId: 'PET-0003',
        name: 'Boncuk',
        species: 'dog' as const,
        breed: 'Labrador Retriever',
        dateOfBirth: new Date('2019-11-08'),
        gender: 'male' as const,
        weight: 28,
        weightUnit: 'kg' as const,
        color: 'Siyah',
        ownerName: 'Mehmet Demir',
        ownerEmail: 'mehmet.demir@email.com',
        ownerPhone: '+90-542-333-0301',
        ownerAddress: 'Bağdat Cad. No:78, Maltepe, İstanbul',
        medicalHistory: ['Artrit', 'Diş Hastalığı'],
        allergies: ['Dana Eti'],
        currentMedications: ['Rimadyl', 'Diş Bakım Çubuğu'],
        vaccinations: [
          { name: 'Kuduz', date: new Date('2023-11-01'), nextDueDate: new Date('2024-11-01') },
          { name: 'Karma Aşı (DHPP)', date: new Date('2023-11-01'), nextDueDate: new Date('2024-11-01') },
          { name: 'Bordetella', date: new Date('2023-11-01'), nextDueDate: new Date('2024-05-01') }
        ],
        spayedNeutered: true,
        assignedVet: 'Dr. Aylin Öztürk',
        status: 'active' as const
      },
      {
        petId: 'PET-0004',
        name: 'Tekir',
        species: 'cat' as const,
        breed: 'Maine Coon',
        dateOfBirth: new Date('2022-02-14'),
        gender: 'male' as const,
        weight: 7,
        weightUnit: 'kg' as const,
        color: 'Tekir',
        microchipNumber: 'CHIP-004-2024',
        ownerName: 'Ayşe Çelik',
        ownerEmail: 'ayse.celik@email.com',
        ownerPhone: '+90-555-444-0401',
        ownerAddress: 'İnönü Cad. No:23/A, Karşıyaka, İzmir',
        medicalHistory: [],
        allergies: [],
        currentMedications: [],
        vaccinations: [
          { name: 'Kuduz', date: new Date('2024-01-15'), nextDueDate: new Date('2025-01-15') },
          { name: 'Kedi Karma (FVRCP)', date: new Date('2024-01-15'), nextDueDate: new Date('2025-01-15') }
        ],
        spayedNeutered: false,
        assignedVet: 'Dr. Aylin Öztürk',
        status: 'active' as const
      },
      {
        petId: 'PET-0005',
        name: 'Çiko',
        species: 'bird' as const,
        breed: 'Afrika Gri Papağanı',
        age: '5 yaş',
        gender: 'male' as const,
        color: 'Gri, Kırmızı Kuyruk',
        ownerName: 'Mustafa Arslan',
        ownerEmail: 'mustafa.arslan@email.com',
        ownerPhone: '+90-538-555-0501',
        ownerAddress: 'Gazi Paşa Bulvarı No:56, Muratpaşa, Antalya',
        medicalHistory: ['Tüy Yolma - düzeldi'],
        allergies: [],
        currentMedications: [],
        vaccinations: [],
        assignedVet: 'Dr. Aylin Öztürk',
        status: 'active' as const
      }
    ];

    const createdPets = await Pet.insertMany(pets);
    console.log(`${createdPets.length} hayvan oluşturuldu`);

    // Create sample appointments
    const appointments = [
      {
        petId: createdPets[0].petId,
        petName: 'Karamel',
        petSpecies: 'Köpek',
        petBreed: 'Golden Retriever',
        ownerName: 'Ahmet Yılmaz',
        ownerEmail: 'ahmet.yilmaz@email.com',
        ownerPhone: '+90-532-111-0101',
        vetName: 'Dr. Aylin Öztürk',
        vetEmail: 'vet@patinova.vet',
        appointmentDate: new Date(),
        appointmentTime: '09:00',
        appointmentType: 'checkup' as const,
        status: 'confirmed' as const,
        notes: 'Yıllık sağlık kontrolü ve aşı güncellemesi',
        symptoms: ['Rutin kontrol'],
        weight: 32,
        temperature: 38.5
      },
      {
        petId: createdPets[1].petId,
        petName: 'Pamuk',
        petSpecies: 'Kedi',
        petBreed: 'İran Kedisi',
        ownerName: 'Elif Kaya',
        ownerEmail: 'elif.kaya@email.com',
        ownerPhone: '+90-535-222-0201',
        vetName: 'Dr. Aylin Öztürk',
        vetEmail: 'vet@patinova.vet',
        appointmentDate: new Date(),
        appointmentTime: '10:30',
        appointmentType: 'follow-up' as const,
        status: 'confirmed' as const,
        notes: 'Böbrek fonksiyonu takibi, kan tahlili değerlendirmesi',
        symptoms: ['Artan susuzluk', 'Sık idrara çıkma'],
        diagnosis: 'Kronik Böbrek Hastalığı Evre 1',
        treatment: 'Böbrek diyetine devam, su alımını izle'
      },
      {
        petId: createdPets[2].petId,
        petName: 'Boncuk',
        petSpecies: 'Köpek',
        petBreed: 'Labrador Retriever',
        ownerName: 'Mehmet Demir',
        ownerEmail: 'mehmet.demir@email.com',
        ownerPhone: '+90-542-333-0301',
        vetName: 'Dr. Aylin Öztürk',
        vetEmail: 'vet@patinova.vet',
        appointmentDate: new Date(),
        appointmentTime: '14:00',
        appointmentType: 'dental' as const,
        status: 'scheduled' as const,
        notes: 'Diş temizliği prosedürü',
        symptoms: ['Ağız kokusu', 'Diş taşı birikimi']
      },
      {
        petId: createdPets[3].petId,
        petName: 'Tekir',
        petSpecies: 'Kedi',
        petBreed: 'Maine Coon',
        ownerName: 'Ayşe Çelik',
        ownerEmail: 'ayse.celik@email.com',
        ownerPhone: '+90-555-444-0401',
        vetName: 'Dr. Aylin Öztürk',
        vetEmail: 'vet@patinova.vet',
        appointmentDate: new Date(Date.now() + 86400000), // Yarın
        appointmentTime: '11:00',
        appointmentType: 'surgery' as const,
        status: 'scheduled' as const,
        notes: 'Kısırlaştırma ameliyatı - aç kalması gerekiyor',
        symptoms: []
      },
      {
        petId: createdPets[4].petId,
        petName: 'Çiko',
        petSpecies: 'Kuş',
        petBreed: 'Afrika Gri Papağanı',
        ownerName: 'Mustafa Arslan',
        ownerEmail: 'mustafa.arslan@email.com',
        ownerPhone: '+90-538-555-0501',
        vetName: 'Dr. Aylin Öztürk',
        vetEmail: 'vet@patinova.vet',
        appointmentDate: new Date(Date.now() + 2 * 86400000),
        appointmentTime: '16:00',
        appointmentType: 'consultation' as const,
        status: 'scheduled' as const,
        notes: 'Tüy ve davranış değerlendirmesi',
        symptoms: ['Tüy yolma kontrolü']
      }
    ];

    const createdAppointments = await Appointment.insertMany(appointments);
    console.log(`${createdAppointments.length} randevu oluşturuldu`);

    // Create sample reports
    const reports = [
      {
        petId: createdPets[0]._id.toString(),
        petName: 'Karamel',
        petSpecies: 'Köpek',
        ownerName: 'Ahmet Yılmaz',
        vetId: 'demo-vet',
        vetName: 'Dr. Aylin Öztürk',
        reportType: 'lab' as const,
        reportDate: new Date(),
        status: 'completed' as const,
        findings: 'Tam kan sayımı normal. Karaciğer ve böbrek fonksiyonları normal sınırlarda. Kolesterolde hafif yükselme.',
        diagnosis: 'Sağlıklı, hafif hiperkolesterolemi',
        recommendations: 'Kilo yönetim diyetine geçiş, egzersiz artırma, 6 ay sonra tekrar kontrol',
        prescriptions: ['Hill\'s Metabolic Diyet'],
        priority: 'low' as const,
        notes: 'Sahip diyet değişiklikleri konusunda bilgilendirildi'
      },
      {
        petId: createdPets[1]._id.toString(),
        petName: 'Pamuk',
        petSpecies: 'Kedi',
        ownerName: 'Elif Kaya',
        vetId: 'demo-vet',
        vetName: 'Dr. Aylin Öztürk',
        reportType: 'lab' as const,
        reportDate: new Date(),
        status: 'reviewed' as const,
        findings: 'BUN: 35 (yüksek), Kreatinin: 2.1 (hafif yüksek), SDMA: 18. İdrar yoğunluğu: 1.025',
        diagnosis: 'Kronik Böbrek Hastalığı - Evre 2',
        recommendations: 'Böbrek diyetine devam, fosfor bağlayıcı eklenmesini düşün, su alımını artır, 3 ay sonra tekrar kontrol',
        prescriptions: ['Royal Canin Renal Support', 'Alüminyum Hidroksit'],
        priority: 'medium' as const,
        notes: 'Hastalık ilerlemesi gözlemlendi, sahip ile görüşüldü'
      },
      {
        petId: createdPets[2]._id.toString(),
        petName: 'Boncuk',
        petSpecies: 'Köpek',
        ownerName: 'Mehmet Demir',
        vetId: 'demo-vet',
        vetName: 'Dr. Aylin Öztürk',
        reportType: 'dental' as const,
        reportDate: new Date(),
        status: 'pending' as const,
        findings: 'Üst sol küçük azı dişinde derece 3 periodontal hastalık. Tüm dişlerde orta düzey diş taşı birikimi.',
        diagnosis: 'Periodontal Hastalık Derece 3',
        recommendations: 'Anestezi altında tam diş temizliği, etkilenen dişin olası çekimi',
        priority: 'high' as const,
        notes: 'Anestezi öncesi kan tahlili planlandı'
      },
      {
        petId: createdPets[4]._id.toString(),
        petName: 'Çiko',
        petSpecies: 'Kuş',
        ownerName: 'Mustafa Arslan',
        vetId: 'demo-vet',
        vetName: 'Dr. Aylin Öztürk',
        reportType: 'diagnostic' as const,
        reportDate: new Date(),
        status: 'completed' as const,
        findings: 'Tüy durumu düzeldi. PBFD belirtisi yok. Vücut kondisyon skoru iyi.',
        diagnosis: 'Sağlıklı - Önceki tüy yolma sorunu düzeldi',
        recommendations: 'Zenginleştirme aktivitelerine devam, dengeli beslenme, düzenli sosyalleşme',
        priority: 'low' as const,
        notes: 'Davranış değişikliği terapisi başarılı'
      }
    ];

    const createdReports = await Report.insertMany(reports);
    console.log(`${createdReports.length} rapor oluşturuldu`);

    console.log('🐾 Veteriner veritabanı başarıyla dolduruldu!');
    process.exit(0);
  } catch (error) {
    console.error('Veritabanı doldurma hatası:', error);
    process.exit(1);
  }
}

seedDatabase();
