# PatiNova Vet - Veteriner Klinik Yönetim Sistemi 🐾

Yapay zeka destekli, kapsamlı bir veteriner klinik yönetim yazılımı. Next.js, TypeScript ve Tailwind CSS ile geliştirilmiştir. Veteriner profesyonellerine hayvan, sahip, randevu, tıbbi rapor yönetimi ve AI destekli veteriner asistanlığı araçları sunar.

## 🐾 Özellikler

### 🔐 Kimlik Doğrulama ve Güvenlik
- **Güvenli Giriş Sistemi**: E-posta/şifre ile profesyonel kimlik doğrulama
- **Korumalı Rotalar**: Tüm hassas sayfalar için kimlik doğrulama gerektirir
- **Oturum Yönetimi**: Güvenli çerezlerle kalıcı giriş durumu
- **Rol Tabanlı Erişim**: Veteriner, Yönetici, Personel ve Resepsiyonist rolleri

### 🎨 Modern Kullanıcı Arayüzü
- **Dikey Kenar Çubuğu**: Veteriner iş akışları için optimize edilmiş profesyonel yan menü
- **Duyarlı Tasarım**: Mobil cihazlara uyumlu, daraltılabilir kenar çubuğu
- **Temiz Panel**: İstatistikler ve hızlı işlemlerle modern kart tabanlı düzen
- **Tutarlı Navigasyon**: Tüm korumalı sayfalarda birleşik kenar çubuğu

### Temel Yönetim
- **Hayvan Yönetimi**: Tür, ırk, tıbbi geçmiş, aşılar ve sahip bilgileriyle eksiksiz hayvan kayıtları
- **Sahip Yönetimi**: İletişim bilgileri ve sahip başına birden fazla hayvan takibi
- **Randevu Planlama**: Kontrol, aşılama, ameliyat, bakım ve daha fazlası için gelişmiş randevu sistemi
- **Tıbbi Raporlar**: Laboratuvar sonuçları, tanılar, tedavi kayıtları ve aşı kayıtları için kapsamlı raporlama

### 🤖 Yapay Zeka Destekli Özellikler
- **Veteriner AI Asistanı**: Semptom analizi, tedavi önerileri ve veteriner araştırması için akıllı sohbet botu
- **Akıllı Öneriler**: Hayvan bakımı ve tedavi planlaması için AI tabanlı içgörüler
- **İlaç Etkileşim Kontrolü**: Hayvanlar için otomatik ilaç güvenliği doğrulama
- **Tıbbi Görüntü Analizi**: Röntgen, ultrason ve tanı görüntülerinin AI ile analizi
- **Risk Değerlendirmesi**: Hayvanlar için AI tabanlı sağlık riski tahminleri
- **Sağlık Trend Analizi**: Popülasyon sağlığı trendlerini izleme ve tahminler
- **Randevu Optimizasyonu**: AI ile randevu planlama optimizasyonu
- **Sesli Giriş**: Sesli veri girişi desteği

## 🛠️ Teknoloji Yığını

### Çekirdek Framework
- **Next.js**: 16.2.6 (App Router ile)
- **React**: 19.2.1
- **TypeScript**: ^5
- **Build Tool**: Turbopack (Next.js 16 yerleşik)

### Kimlik Doğrulama ve Veritabanı
- **NextAuth.js**: ^4.24.13
- **Mongoose**: ^9.0.0
- **MongoDB**: ^6.18.0
- **bcryptjs**: ^3.0.2

### UI ve Stil
- **Tailwind CSS**: ^4
- **Lucide React**: ^0.555.0
- **React Hot Toast**: ^2.6.0

### Ek Kütüphaneler
- **html2canvas**: ^1.4.1
- **jspdf**: ^3.0.2
- **cookies-next**: ^6.1.0

## 📁 Proje Yapısı

```
patinova-vet/
├── app/                          # Next.js App Router
│   ├── page.tsx                 # Ana Panel (Korumalı)
│   ├── login/                   # Kimlik Doğrulama
│   ├── pets/                    # Hayvan Yönetimi (Korumalı)
│   │   ├── page.tsx            # Hayvan Listesi
│   │   ├── new/                # Yeni Hayvan Ekle
│   │   └── [id]/               # Hayvan Detayları ve Düzenleme
│   ├── owners/                  # Sahip Yönetimi (Korumalı)
│   ├── appointments/            # Randevu Yönetimi (Korumalı)
│   ├── reports/                 # Tıbbi Raporlar (Korumalı)
│   ├── ai-assistant/            # AI Veteriner Asistanı (Korumalı)
│   ├── ai-treatment-recommendations/  # AI Tedavi Planları
│   ├── ai-drug-interaction/     # AI İlaç Etkileşimi
│   ├── ai-medical-image/        # AI Tıbbi Görüntü Analizi
│   ├── ai-risk-assessment/      # AI Risk Değerlendirmesi
│   ├── ai-health-trends/        # AI Sağlık Trendleri
│   ├── ai-health-analytics/     # AI Sağlık Analitiği
│   ├── ai-appointment-optimizer/ # AI Randevu Optimizasyonu
│   ├── ai-voice-input/          # AI Sesli Giriş
│   ├── ai-settings/             # AI Model Ayarları
│   ├── components/              # Yeniden Kullanılabilir Bileşenler
│   └── api/                     # API Rotaları
│       ├── pets/               # Hayvan CRUD işlemleri
│       ├── appointments/       # Randevu yönetimi
│       ├── reports/            # Rapor yönetimi
│       └── ai/                 # AI servis uç noktaları
├── models/                      # MongoDB Modelleri
│   ├── Pet.ts                  # Hayvan şeması
│   ├── Owner.ts                # Sahip şeması
│   ├── Appointment.ts          # Randevu şeması
│   ├── Report.ts               # Tıbbi rapor şeması
│   ├── User.ts                 # Kullanıcı şeması
│   └── AIModel.ts              # AI model şeması
├── lib/                         # Yardımcı Araçlar
├── messages/                    # Türkçe dil dosyaları
└── scripts/                     # Yardımcı Betikler
```

## 🚀 Başlangıç

### Gereksinimler
- Node.js 18+
- npm veya yarn
- MongoDB veritabanı (yerel veya bulut)

### Kurulum

1. **Depoyu klonlayın**
   ```bash
   git clone <repo-url>
   cd patinova-vet
   ```

2. **Bağımlılıkları yükleyin**
   ```bash
   npm install
   ```

3. **Ortam değişkenlerini yapılandırın**
   `.env.local` dosyası oluşturun:
   ```env
   MONGODB_URI=mongodb://127.0.0.1:27017/patinova-vet
   NEXTAUTH_URL=http://localhost:3001
   NEXTAUTH_SECRET=your-secret-key-here
   OPENAI_API_KEY=sk-your-api-key
   ```

4. **Veritabanını doldurun**
   ```bash
   npm run seed
   ```

5. **Geliştirme sunucusunu başlatın**
   ```bash
   npm run dev -- --port 3001
   ```

6. **Tarayıcınızı açın**
   [http://localhost:3001](http://localhost:3001) adresine gidin

### 🔐 Giriş Bilgileri

| Rol | E-posta | Şifre |
|-----|---------|-------|
| **Veteriner** | `vet@patinova.vet` | `password123` |
| **Yönetici** | `admin@patinova.vet` | `password123` |
| **Personel** | `staff@patinova.vet` | `password123` |
| **Resepsiyonist** | `receptionist@patinova.vet` | `password123` |

### Kullanılabilir Betikler

| Komut | Açıklama |
|-------|----------|
| `npm run dev` | Turbopack ile geliştirme sunucusu |
| `npm run build` | Üretim için derleme |
| `npm run start` | Üretim sunucusu |
| `npm run lint` | ESLint çalıştır |
| `npm run seed` | Veritabanını örnek verilerle doldur |

## 🎯 Temel Sayfalar

### Panel (`/`)
- Klinik istatistiklerine genel bakış
- Son aktivite akışı
- Yaklaşan randevular
- Hızlı işlemler

### Hayvanlar (`/pets`)
- Tür bazlı arama ve filtreleme ile hayvan dizini
- Hayvan durum yönetimi (aktif, pasif, vefat)
- Hayvan kayıtlarına hızlı erişim

### Randevular (`/appointments`)
- Günlük randevu takvimi
- Randevu türleri: Muayene, Kontrol, Aşı, Ameliyat, Bakım, Diş, Acil
- Durum takibi (planlandı, onaylandı, devam ediyor, tamamlandı, iptal, gelmedi)

### Tıbbi Raporlar (`/reports`)
- Laboratuvar sonuçları, tanılar, tedavi kayıtları
- Aşı kayıtları
- Öncelik bazlı organizasyon
- PDF oluşturma ve indirme

### AI Asistan (`/ai-assistant`)
- Veteriner soru yanıtlama
- Hayvan semptom analizi
- Tedavi araştırması
- İlaç etkileşim kontrolü

## 🐾 Desteklenen Hayvan Türleri

- 🐕 Köpekler
- 🐱 Kediler
- 🦜 Kuşlar
- 🐰 Tavşanlar
- 🐹 Hamsterlar
- 🐠 Balıklar
- 🦎 Sürüngenler
- 🐴 Atlar
- Diğer egzotik hayvanlar

## 🔧 Yapılandırma

### MongoDB Bağlantısı
Sistem veri depolama için MongoDB kullanır. `.env.local` dosyasında bağlantı dizginizi yapılandırın:
```
MONGODB_URI=mongodb://127.0.0.1:27017/patinova-vet
```

### AI Modelleri
AI Ayarları sayfasından şu özellikler için AI modellerini yapılandırın:
- Semptom analizi
- Tedavi önerileri
- İlaç etkileşim kontrolü
- Tıbbi görüntü analizi

## 📱 Duyarlı Tasarım

Uygulama tam duyarlıdır ve şu cihazlar için optimize edilmiştir:
- **Masaüstü**: Genişletilmiş navigasyonla tam kenar çubuğu
- **Tablet**: Dokunmaya uygun kontrollerle uyarlanabilir kenar çubuğu
- **Mobil**: Mobil için optimize edilmiş daraltılabilir kenar çubuğu

## 🔒 Güvenlik Özellikleri

- **Kimlik Doğrulama Gerekli**: Tüm hassas sayfalar korumalı
- **Form Doğrulama**: İstemci ve sunucu tarafı doğrulama
- **Güvenli Yönlendirme**: Korumalı rota uygulaması
- **Oturum Yönetimi**: Güvenli çerez yönetimi
- **Middleware Koruması**: Sunucu seviyesinde rota koruması

## 🚀 Dağıtım

### Vercel (Önerilen)
1. Kodunuzu GitHub'a gönderin
2. Deponuzu Vercel'e bağlayın
3. Vercel panelinde ortam değişkenlerini ekleyin
4. Her gönderide otomatik dağıtım

### Diğer Platformlar
Uygulama Node.js destekleyen herhangi bir platforma dağıtılabilir:
- Netlify
- AWS
- Google Cloud
- DigitalOcean

## 📄 Lisans

Bu proje MIT Lisansı altında lisanslanmıştır.

---

PatiNova Vet ❤️ ile veteriner profesyonelleri için geliştirilmiştir.
