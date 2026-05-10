import { AIModel, aiConfigManager } from './ai-config';
import { isOpenAIVisionCapableModel } from './openai-runtime';

export interface AIRequest {
  prompt: string;
  modelId: string;
  maxTokens?: number;
  temperature?: number;
  context?: string;
}

export interface AIResponse {
  success: boolean;
  content?: string;
  error?: string;
  modelUsed: string;
  tokensUsed: number;
  responseTime: number;
  cost: number;
  fallback?: boolean;
}

export interface MedicalAnalysisRequest {
  symptoms: string[];
  patientAge: number;
  patientGender: string;
  medicalHistory: string[];
  vitalSigns: Record<string, string | number>;
  modelId: string;
}

export interface DrugInteractionRequest {
  medications: string[];
  patientAge: number;
  patientSpecies?: string;
  patientGender?: string;
  patientWeight?: string | number;
  medicalConditions: string[];
  allergies: string[];
  modelId: string;
}

export interface ImageAnalysisRequest {
  imageData: string; // base64 encoded
  imageType: 'clinical_photo' | 'xray' | 'ct' | 'mri' | 'ultrasound';
  analysisType: 'diagnosis' | 'abnormality' | 'measurement';
  modelId: string;
  imageFormat?: string; // jpeg, png, etc.
}

export class AIService {
  private configManager = aiConfigManager;

  async generateText(request: AIRequest): Promise<AIResponse> {
    const model = await this.configManager.getModel(request.modelId);
    if (!model) {
      return this.createFallbackAIResponse('fallback', 'Model bulunamadı.');
    }

    try {
      const startTime = Date.now();
      
      let response: { content: string };
      
      switch (model.provider) {
        case 'OpenAI':
          response = await this.callOpenAI(request, model);
          break;
        case 'Anthropic':
          response = await this.callAnthropic(request, model);
          break;
        case 'Google':
          response = await this.callGoogle(request, model);
          break;
        default:
          throw new Error(`Unsupported provider: ${model.provider}`);
      }

      const responseTime = Date.now() - startTime;
      const tokensUsed = this.estimateTokens(request.prompt + (response.content || ''));
      const cost = (tokensUsed / 1000) * model.cost;

      return {
        success: true,
        content: response.content,
        modelUsed: model.name,
        tokensUsed,
        responseTime,
        cost
      };

    } catch (error) {
      return this.createFallbackAIResponse(
        model.name,
        error instanceof Error ? error.message : 'Bilinmeyen AI servis hatası.'
      );
    }
  }

  async analyzeMedicalSymptoms(request: MedicalAnalysisRequest): Promise<AIResponse> {
    const prompt = this.buildMedicalPrompt(request);
    return this.generateText({
      prompt,
      modelId: request.modelId,
      maxTokens: 1000,
      temperature: 0.1
    });
  }

  async checkDrugInteractions(request: DrugInteractionRequest): Promise<AIResponse> {
    const prompt = this.buildDrugInteractionPrompt(request);
    const response = await this.generateText({
      prompt,
      modelId: request.modelId,
      maxTokens: 800,
      temperature: 0.1
    });

    if (!response.content || response.fallback || this.isProviderFallbackContent(response.content)) {
      return this.createDrugInteractionFallbackResponse(
        request,
        response.error || response.content || 'AI sağlayıcısı içerik döndürmedi.'
      );
    }

    return response;
  }

  async analyzeMedicalImage(request: ImageAnalysisRequest): Promise<AIResponse> {
    console.log('Looking for model with ID:', request.modelId);
    console.log('Available models:', this.configManager.getModels().map(m => ({ id: m.id, name: m.name, model: m.model })));
    
    const model = await this.configManager.getModel(request.modelId);
    if (!model) {
      console.error('Model not found with ID:', request.modelId);
      return this.createFallbackAIResponse('fallback', 'Model bulunamadı.');
    }

    try {
      const startTime = Date.now();
      
      let response: { content: string };
      
      // Check if model supports vision
      if (this.isVisionCapableModel(model)) {
        if (model.provider === 'Google' && model.model.includes('vision')) {
          response = await this.callGoogleVision(request, model);
        } else if (model.provider === 'OpenAI' && this.isOpenAIVisionModel(model.model)) {
          response = await this.callOpenAIVision(request, model);
        } else if (model.provider === 'Anthropic' && this.isAnthropicVisionModel(model.model)) {
          response = await this.callAnthropicVision(request, model);
        } else {
          // Fallback to text-based analysis for other vision models
          const prompt = this.buildImageAnalysisPrompt(request);
          return this.generateText({
            prompt,
            modelId: request.modelId,
            maxTokens: 600,
            temperature: 0.1
          });
        }
      } else {
        // Model doesn't support vision - fallback to text-based analysis
        const prompt = this.buildImageAnalysisPrompt(request);
        return this.generateText({
          prompt,
          modelId: request.modelId,
          maxTokens: 600,
          temperature: 0.1
        });
      }

      const responseTime = Date.now() - startTime;
      const tokensUsed = this.estimateTokens(response.content || '');
      const cost = (tokensUsed / 1000) * model.cost;

      return {
        success: true,
        content: response.content,
        modelUsed: model.name,
        tokensUsed,
        responseTime,
        cost
      };

    } catch (error) {
      return this.createFallbackAIResponse(
        model.name,
        error instanceof Error ? error.message : 'Bilinmeyen AI görüntü analiz hatası.'
      );
    }
  }

  private async callOpenAI(request: AIRequest, model: AIModel): Promise<any> {
    const response = await fetch('/api/ai/openai', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        prompt: request.prompt,
        model: model.model,
        maxTokens: request.maxTokens || model.maxTokens,
        temperature: request.temperature || model.temperature,
        apiKey: model.apiKey
      })
    });

    const data = await this.readEndpointJson(response);

    if (!response.ok) {
      throw new Error(this.getEndpointError(data, response, 'OpenAI API error'));
    }

    if (!data?.content) {
      throw new Error(this.getEndpointError(data, response, 'OpenAI yanıtında içerik yok'));
    }

    return { content: data.content };
  }

  private async callAnthropic(request: AIRequest, model: AIModel): Promise<any> {
    const response = await fetch('/api/ai/anthropic', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        prompt: request.prompt,
        model: model.model,
        maxTokens: request.maxTokens || model.maxTokens,
        temperature: request.temperature || model.temperature,
        apiKey: model.apiKey
      })
    });

    const data = await this.readEndpointJson(response);

    if (!response.ok) {
      throw new Error(this.getEndpointError(data, response, 'Anthropic API error'));
    }

    if (!data?.content) {
      throw new Error(this.getEndpointError(data, response, 'Anthropic yanıtında içerik yok'));
    }

    return { content: data.content };
  }

  private async callGoogle(request: AIRequest, model: AIModel): Promise<any> {
    const response = await fetch('/api/ai/google', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        prompt: request.prompt,
        model: model.model,
        maxTokens: request.maxTokens || model.maxTokens,
        temperature: request.temperature || model.temperature,
        apiKey: model.apiKey
      })
    });

    const data = await this.readEndpointJson(response);

    if (!response.ok) {
      throw new Error(this.getEndpointError(data, response, 'Google API error'));
    }

    if (!data?.content) {
      throw new Error(this.getEndpointError(data, response, 'Google yanıtında içerik yok'));
    }

    return { content: data.content };
  }

  private async callGoogleVision(request: ImageAnalysisRequest, model: AIModel): Promise<any> {
    const response = await fetch('/api/ai/google-vision', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        imageData: request.imageData,
        imageType: request.imageType,
        analysisType: request.analysisType,
        model: model.model,
        apiKey: model.apiKey
      })
    });

    const data = await this.readEndpointJson(response);

    if (!response.ok) {
      throw new Error(this.getEndpointError(data, response, 'Google Vision API error'));
    }

    if (!data?.content) {
      throw new Error(this.getEndpointError(data, response, 'Google Vision yanıtında içerik yok'));
    }

    return { content: data.content };
  }

  private buildMedicalPrompt(request: MedicalAnalysisRequest): string {
    return `Bir veteriner tıbbi AI asistanı olarak aşağıdaki hasta bilgilerini analiz et ve kapsamlı değerlendirmeyi kesinlikle Türkçe, yapılandırılmış biçimde ver:

Patient Profile:
- Age: ${request.patientAge}
- Gender: ${request.patientGender}
- Symptoms: ${request.symptoms.join(', ')}
- Medical History: ${request.medicalHistory.join(', ')}
- Vital Signs: ${JSON.stringify(request.vitalSigns)}

Analizi aşağıdaki yapılandırılmış formatta Türkçe olarak sun:

**POSSIBLE CONDITIONS:**
List 2-3 most likely conditions with:
- Condition name
- Probability percentage (60-95%)
- Urgency level (low/medium/high/critical)
- Brief description

**RISK ASSESSMENT:**
- Overall risk level (low/medium/high/critical)
- Key risk factors identified
- Specific recommendations

**TREATMENT PLAN:**
- Immediate actions needed
- Medication considerations (with medical consultation note)
- Lifestyle modifications
- Follow-up timeline

Analizini kanıta dayalı tıp ve güncel klinik kılavuzlara dayandır. Önerilerinde net, uygulanabilir ve Türkçe ol.`;
  }

  private buildDrugInteractionPrompt(request: DrugInteractionRequest): string {
    return `Bir veteriner tıbbi AI asistanı olarak aşağıdaki ilaçlar için olası ilaç etkileşimlerini analiz et. Yanıtı kesinlikle Türkçe ver:

Medications: ${request.medications.join(', ')}
Species: ${request.patientSpecies || 'Belirtilmedi'}
Patient Age: ${request.patientAge}
Patient Gender: ${request.patientGender || 'Belirtilmedi'}
Patient Weight: ${request.patientWeight || 'Belirtilmedi'}
Medical Conditions: ${request.medicalConditions.join(', ')}
Allergies: ${request.allergies.join(', ')}

Lütfen Türkçe olarak şunları sağla:
1. Olası ilaç-ilaç etkileşimleri
2. İlaç-hastalık etkileşimleri
3. Kontrendikasyonlar
4. Önerilen izlem ve takip parametreleri
5. Daha güvenli alternatif yaklaşım önerileri

Klinik açıdan anlamlı etkileşimlere odaklan ve kanıta dayalı öneriler ver.`;
  }

  private createDrugInteractionFallbackResponse(request: DrugInteractionRequest, reason: string): AIResponse {
    const medications = request.medications.map(medication => medication.trim()).filter(Boolean);
    const medicationNames = medications.map(medication => this.extractMedicationName(medication));
    const lowerNames = medicationNames.map(name => name.toLowerCase());
    const species = (request.patientSpecies || '').toLowerCase();
    const conditionText = request.medicalConditions.join(' ').toLowerCase();
    const allergyText = request.allergies.join(' ').toLowerCase();
    const findings: Array<{ risk: 'Kritik' | 'Yüksek' | 'Orta' | 'Düşük'; drugs: string; meaning: string; recommendation: string }> = [];
    const monitoring = new Set<string>();
    const contraindications = new Set<string>();

    const hasMedication = (patterns: string[]) => lowerNames.some(name => patterns.some(pattern => name.includes(pattern)));
    const listedDrug = (patterns: string[]) => medicationNames.find((name, index) => patterns.some(pattern => lowerNames[index].includes(pattern))) || patterns[0];
    const addFinding = (
      risk: 'Kritik' | 'Yüksek' | 'Orta' | 'Düşük',
      drugs: string,
      meaning: string,
      recommendation: string
    ) => {
      findings.push({ risk, drugs, meaning, recommendation });
    };

    const hasIbuprofen = hasMedication(['ibuprofen', 'ibuprofenum']);
    const hasAspirin = hasMedication(['aspirin', 'asetilsalisilik', 'acetylsalicylic']);
    const hasAcetaminophen = hasMedication(['acetaminophen', 'paracetamol', 'parasetamol']);
    const hasSteroid = hasMedication(['prednisolone', 'prednizolon', 'prednisone', 'dexamethasone', 'deksametazon', 'methylprednisolone']);
    const hasAceInhibitor = hasMedication(['lisinopril', 'enalapril', 'benazepril', 'ramipril']);
    const hasDiuretic = hasMedication(['furosemide', 'furosemid', 'spironolactone', 'hidroklorotiyazid', 'hydrochlorothiazide']);
    const hasOmeprazole = hasMedication(['omeprazole', 'omeprazol']);
    const hasMetformin = hasMedication(['metformin']);
    const hasAtorvastatin = hasMedication(['atorvastatin', 'atorvastatin']);
    const hasDoxycycline = hasMedication(['doxycycline', 'doksisiklin']);
    const hasEnrofloxacin = hasMedication(['enrofloxacin', 'enrofloksasin', 'baytril']);
    const hasInsulin = hasMedication(['insulin', 'insülin']);

    if (hasIbuprofen) {
      addFinding(
        'Kritik',
        listedDrug(['ibuprofen']),
        'İbuprofen kedi ve köpeklerde mide-bağırsak kanaması, böbrek hasarı ve toksisite açısından yüksek risklidir.',
        'Veteriner hekim özellikle önermediyse kullanımı durdurulmalı ve acil risk değerlendirmesi yapılmalıdır.'
      );
      contraindications.add('İbuprofen veteriner onayı olmadan kedi/köpek hastalarda kullanılmamalıdır.');
      monitoring.add('Kusma, siyah dışkı, iştahsızlık, halsizlik ve idrar miktarında azalma izlenmelidir.');
    }

    if (hasAcetaminophen) {
      addFinding(
        species.includes('cat') || species.includes('kedi') ? 'Kritik' : 'Yüksek',
        listedDrug(['acetaminophen', 'paracetamol', 'parasetamol']),
        'Parasetamol özellikle kedilerde ciddi toksisite; köpeklerde karaciğer hasarı ve kan hücresi problemleri oluşturabilir.',
        'Doz ve tür güvenliği veteriner hekim tarafından doğrulanmadan uygulanmamalıdır.'
      );
      contraindications.add('Parasetamol/acetaminophen özellikle kedilerde acil toksisite riski taşır.');
      monitoring.add('Mukozalarda morarma, solunum sıkıntısı, halsizlik, kusma ve sarılık bulguları izlenmelidir.');
    }

    if (hasAspirin) {
      addFinding(
        'Orta',
        listedDrug(['aspirin']),
        'Aspirin mide kanaması, pıhtılaşma etkisi ve böbrek yükü oluşturabilir; doz aralığı türlere göre dar güvenlik payına sahiptir.',
        'NSAID kullanımı veteriner doz planı olmadan sürdürülmemelidir.'
      );
      monitoring.add('Gastrointestinal kanama, kusma, dışkı rengi ve böbrek parametreleri izlenmelidir.');
    }

    if ((hasIbuprofen || hasAspirin) && hasSteroid) {
      addFinding(
        'Yüksek',
        'NSAID + kortikosteroid',
        'NSAID ve kortikosteroid kombinasyonu mide ülseri ve kanama riskini belirgin artırır.',
        'Birlikte kullanım genellikle kaçınılması gereken bir kombinasyondur; gastroproteksiyon ve alternatif ağrı yönetimi değerlendirilmelidir.'
      );
      contraindications.add('NSAID + steroid kombinasyonu ülser/kanama riski nedeniyle veteriner kontrolü olmadan kullanılmamalıdır.');
    }

    if ((hasIbuprofen || hasAspirin) && hasAceInhibitor) {
      addFinding(
        'Yüksek',
        'NSAID + ACE inhibitörü',
        'NSAID kullanımı ACE inhibitörlerinin böbrek kan akımı ve tansiyon üzerindeki etkilerini bozabilir.',
        'Böbrek fonksiyonları ve hidrasyon durumu kontrol edilmeden birlikte kullanım önerilmez.'
      );
      monitoring.add('BUN, kreatinin, elektrolitler, tansiyon ve hidrasyon durumu izlenmelidir.');
    }

    if (hasAceInhibitor && hasDiuretic) {
      addFinding(
        'Orta',
        'ACE inhibitörü + diüretik',
        'Tansiyon düşüklüğü, dehidrasyon ve böbrek fonksiyonlarında bozulma riski artabilir.',
        'Doz titrasyonu, böbrek paneli ve elektrolit takibi planlanmalıdır.'
      );
      monitoring.add('Tansiyon, elektrolitler, böbrek fonksiyonları ve sıvı dengesi izlenmelidir.');
    }

    if (hasMetformin) {
      addFinding(
        conditionText.includes('böbrek') || conditionText.includes('renal') || conditionText.includes('kidney') ? 'Yüksek' : 'Orta',
        listedDrug(['metformin']),
        'Metformin veteriner hastalarda tür, endikasyon ve böbrek/karaciğer fonksiyonuna göre dikkat gerektirir; gastrointestinal yan etkiler görülebilir.',
        'Böbrek ve karaciğer fonksiyonları bilinmiyorsa tedavi planı tekrar değerlendirilmelidir.'
      );
      monitoring.add('İştah, kusma/ishal, kan şekeri ve böbrek-karaciğer parametreleri izlenmelidir.');
    }

    if (hasAtorvastatin) {
      addFinding(
        'Orta',
        listedDrug(['atorvastatin']),
        'Atorvastatin rutin veteriner kullanımı sınırlı olan bir ilaçtır; karaciğer ve kas yan etkileri açısından dikkat gerektirir.',
        'Kullanım gerekçesi ve alternatifleri veteriner hekim tarafından doğrulanmalıdır.'
      );
      monitoring.add('Karaciğer enzimleri, kas ağrısı/halsizlik ve iştah değişiklikleri izlenmelidir.');
    }

    if (hasOmeprazole) {
      addFinding(
        'Düşük',
        listedDrug(['omeprazole', 'omeprazol']),
        'Omeprazol genelde destek amaçlı kullanılır; bazı ilaçların emilimini değiştirebilir.',
        'Diğer ilaçlarla uygulama saati ayrımı ve tedavi süresi klinik ihtiyaca göre belirlenmelidir.'
      );
    }

    if (hasDoxycycline) {
      addFinding(
        'Orta',
        listedDrug(['doxycycline', 'doksisiklin']),
        'Doksisiklin özellikle kedilerde özofagus irritasyonu yapabilir; kalsiyum/demir içeren ürünlerle emilim azalabilir.',
        'Bol su/yiyecek ile verilmesi ve mineral takviyeleriyle saat ayrımı değerlendirilmelidir.'
      );
      monitoring.add('Yutma güçlüğü, kusma ve iştah azalması izlenmelidir.');
    }

    if (hasEnrofloxacin) {
      addFinding(
        'Orta',
        listedDrug(['enrofloxacin', 'enrofloksasin', 'baytril']),
        'Enrofloksasin nörolojik hassasiyet, büyüme çağındaki hastalarda eklem/kıkırdak riski ve mineral takviyeleriyle emilim azalması açısından dikkat gerektirir.',
        'Yaş, tür ve nöbet öyküsüne göre uygunluk veteriner hekim tarafından doğrulanmalıdır.'
      );
      monitoring.add('Nörolojik bulgular, iştah, kusma/ishal ve tedavi yanıtı izlenmelidir.');
    }

    if (hasInsulin && hasSteroid) {
      addFinding(
        'Yüksek',
        'İnsülin + kortikosteroid',
        'Kortikosteroidler kan şekerini yükselterek insülin ihtiyacını değiştirebilir.',
        'Kan şekeri takibi sıklaştırılmalı ve doz ayarı veteriner hekim tarafından yapılmalıdır.'
      );
      monitoring.add('Kan şekeri eğrisi, su içme/idrar miktarı ve hipoglisemi belirtileri izlenmelidir.');
    }

    medications.forEach((medication, index) => {
      const name = lowerNames[index];
      if (allergyText && name && allergyText.includes(name)) {
        addFinding(
          'Yüksek',
          medicationNames[index],
          'Girilen alerji bilgisi ile ilaç adı eşleşiyor.',
          'Alerji doğrulanana kadar bu ilaç uygulanmamalı, alternatif tedavi değerlendirilmelidir.'
        );
        contraindications.add(`${medicationNames[index]} için alerji kaydı kontrol edilmelidir.`);
      }
    });

    if (conditionText.includes('böbrek') || conditionText.includes('renal') || conditionText.includes('kidney')) {
      monitoring.add('Böbrek hastalığı öyküsünde nefrotoksik ilaçlar ve NSAID kullanımı özellikle dikkatle değerlendirilmelidir.');
    }

    if (conditionText.includes('karaciğer') || conditionText.includes('liver') || conditionText.includes('hepatic')) {
      monitoring.add('Karaciğer hastalığı öyküsünde hepatotoksik ilaçlar için ALT/AST ve klinik belirti takibi planlanmalıdır.');
    }

    if (findings.length === 0) {
      addFinding(
        'Düşük',
        medications.join(', '),
        'Yerel güvenlik kurallarında belirgin yüksek riskli etkileşim saptanmadı.',
        'Yine de doz, tür, kilo, gebelik durumu ve organ fonksiyonları veteriner hekim tarafından doğrulanmalıdır.'
      );
      monitoring.add('Tedavi başlangıcından sonra iştah, kusma/ishal, davranış değişikliği ve klinik yanıt izlenmelidir.');
    }

    const overallRisk = this.getHighestDrugRisk(findings.map(finding => finding.risk));
    const riskDescription = {
      Kritik: 'Acil veteriner hekim değerlendirmesi gerekir.',
      Yüksek: 'Tedavi uygulanmadan önce veteriner hekim tarafından tekrar değerlendirilmelidir.',
      Orta: 'Yakın takip ve doz/uygulama doğrulaması gerekir.',
      Düşük: 'Belirgin majör etkileşim saptanmadı; rutin klinik takip sürmelidir.',
    }[overallRisk];

    const tableRows = findings
      .map(finding => `| ${finding.risk} | ${finding.drugs} | ${finding.meaning} | ${finding.recommendation} |`)
      .join('\n');

    const content = [
      '### Genel Risk Özeti',
      `- Genel risk: ${overallRisk}`,
      `- Değerlendirilen ilaç sayısı: ${medications.length}`,
      `- Değerlendirilen ilaçlar: ${medications.join(', ')}`,
      `- Klinik yorum: ${riskDescription}`,
      '',
      '### Tespit Edilen Etkileşimler ve Uyarılar',
      '| Risk | İlaç(lar) | Klinik Anlamı | Öneri |',
      '| --- | --- | --- | --- |',
      tableRows,
      '',
      '### Kontrendikasyon / Dikkat Noktaları',
      ...(contraindications.size > 0
        ? Array.from(contraindications).map(item => `- ${item}`)
        : ['- Girilen verilerle açık bir kontrendikasyon saptanmadı; hasta türü, kilo ve doz doğrulanmalıdır.']),
      '',
      '### İzlem Önerileri',
      ...Array.from(monitoring).map(item => `- ${item}`),
      '- Beklenmeyen halsizlik, kusma, ishal, kanama, solunum sıkıntısı, nöbet veya davranış değişikliği görülürse acil değerlendirme yapılmalıdır.',
      '',
      '### Sonraki Klinik Adım',
      '- İlaç dozlarını hayvanın türü, kilosu, yaşı ve organ fonksiyonlarına göre tekrar doğrulayın.',
      '- Yüksek veya kritik risk varsa ilacı uygulamadan önce veteriner hekimin alternatif tedavi planı oluşturması gerekir.',
      '',
      `Teknik not: AI sağlayıcısı gerçek zamanlı yanıt üretemediği için bu sonuç yerel güvenlik kurallarıyla oluşturuldu. Ayrıntı: ${reason.replace(/\s+/g, ' ').trim().slice(0, 180)}`
    ].join('\n');

    return {
      success: true,
      content,
      error: reason,
      modelUsed: 'Yerel ilaç güvenliği değerlendirmesi',
      tokensUsed: this.estimateTokens(content),
      responseTime: 0,
      cost: 0,
      fallback: true
    };
  }

  private extractMedicationName(medication: string) {
    return medication.split('(')[0].split('-')[0].trim() || medication.trim();
  }

  private getHighestDrugRisk(risks: Array<'Kritik' | 'Yüksek' | 'Orta' | 'Düşük'>) {
    if (risks.includes('Kritik')) return 'Kritik';
    if (risks.includes('Yüksek')) return 'Yüksek';
    if (risks.includes('Orta')) return 'Orta';
    return 'Düşük';
  }

  private isProviderFallbackContent(content: string) {
    const normalized = content.toLowerCase();
    return (
      normalized.includes('ai sağlayıcısı') ||
      normalized.includes('ai servisi şu anda') ||
      normalized.includes('güvenli yerel değerlendirme gösteriliyor')
    );
  }

  // Helper functions to check vision capabilities
  private isVisionCapableModel(model: AIModel): boolean {
    if (model.provider === 'OpenAI') {
      return isOpenAIVisionCapableModel(model.model);
    }

    const visionModels = {
      'Anthropic': ['claude-3.5-sonnet', 'claude-3.5-haiku', 'claude-3.5-opus', 'claude-3-opus', 'claude-3-sonnet', 'claude-3-haiku'],
      'Google': ['gemini-1.5-pro', 'gemini-1.5-flash', 'gemini-pro-vision', 'gemini-ultra']
    };
    
    return visionModels[model.provider as keyof typeof visionModels]?.includes(model.model) || false;
  }

  private isOpenAIVisionModel(modelName: string): boolean {
    return isOpenAIVisionCapableModel(modelName);
  }

  private isAnthropicVisionModel(modelName: string): boolean {
    return ['claude-3.5-sonnet', 'claude-3.5-haiku', 'claude-3.5-opus', 'claude-3-opus', 'claude-3-sonnet', 'claude-3-haiku'].includes(modelName);
  }

  // OpenAI Vision API call
  private async callOpenAIVision(request: ImageAnalysisRequest, model: AIModel): Promise<any> {
    const imageUrl = this.buildOpenAIImageDataUrl(request.imageData, request.imageFormat);

    const requestBody = {
      messages: [
        {
          role: 'user',
          content: [
            {
              type: 'text',
              text: this.buildImageAnalysisPrompt(request)
            },
            {
              type: 'image_url',
              image_url: {
                url: imageUrl,
                detail: 'auto'
              }
            }
          ]
        }
      ],
      model: model.model,
      maxTokens: 3000,
      temperature: 0.1,
      apiKey: model.apiKey
    };

    const response = await fetch('/api/ai/openai-vision', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(requestBody)
    });

    const data = await this.readEndpointJson(response);

    if (!response.ok) {
      throw new Error(this.getEndpointError(data, response, 'OpenAI Vision API error'));
    }

    if (!data?.content) {
      throw new Error(this.getEndpointError(data, response, 'OpenAI Vision yanıtında içerik yok'));
    }

    return { content: data.content };
  }

  private buildOpenAIImageDataUrl(imageData: string, imageFormat?: string): string {
    const trimmedImageData = imageData.trim();

    if (!trimmedImageData) {
      throw new Error('Görüntü verisi boş.');
    }

    if (trimmedImageData.startsWith('data:image/')) {
      return trimmedImageData;
    }

    const normalizedFormat = this.normalizeOpenAIImageFormat(imageFormat);
    return `data:image/${normalizedFormat};base64,${trimmedImageData}`;
  }

  private normalizeOpenAIImageFormat(imageFormat?: string): string {
    const normalizedFormat = (imageFormat || 'jpeg').toLowerCase();
    const format = normalizedFormat === 'jpg' ? 'jpeg' : normalizedFormat;

    if (['jpeg', 'png', 'webp', 'gif'].includes(format)) {
      return format;
    }

    throw new Error(`OpenAI Vision yalnızca PNG, JPEG, WEBP veya hareketli olmayan GIF görüntülerini destekler. Yüklenen format: ${imageFormat || 'bilinmiyor'}.`);
  }

  // Anthropic Vision API call
  private async callAnthropicVision(request: ImageAnalysisRequest, model: AIModel): Promise<any> {
    const response = await fetch('/api/ai/anthropic-vision', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        messages: [
          {
            role: 'user',
            content: [
              {
                type: 'text',
                text: this.buildImageAnalysisPrompt(request)
              },
              {
                type: 'image',
                source: {
                  type: 'base64',
                  media_type: 'image/jpeg',
                  data: request.imageData
                }
              }
            ]
          }
        ],
        model: model.model,
        max_tokens: 1000,
        temperature: 0.1,
        apiKey: model.apiKey
      })
    });

    const data = await this.readEndpointJson(response);

    if (!response.ok) {
      throw new Error(this.getEndpointError(data, response, 'Anthropic Vision API error'));
    }

    if (!data?.content) {
      throw new Error(this.getEndpointError(data, response, 'Anthropic Vision yanıtında içerik yok'));
    }

    return { content: data.content };
  }

  private buildImageAnalysisPrompt(request: ImageAnalysisRequest): string {
    const imageTypeLabel = {
      clinical_photo: 'Klinik fotoğraf',
      xray: 'Röntgen',
      ct: 'BT',
      mri: 'MR',
      ultrasound: 'Ultrason',
    }[request.imageType];

    return `Bir veteriner tıbbi AI asistanı olarak aşağıdaki tıbbi görüntüyü analiz et ve kapsamlı değerlendirmeyi kesinlikle Türkçe ver:

Görüntü Türü: ${imageTypeLabel}
Analiz Türü: ${request.analysisType}

Önemli bağlam:
- Görüntü klinik fotoğraf ise deri, göz, ağız, yara, şişlik, kızarıklık, akıntı, travma ve yüzeysel lezyon bulgularına odaklan.
- Görüntü radyolojik ise kemik, organ, yumuşak doku ve görüntüleme kalitesi bulgularına odaklan.
- Görüntü türünü yanlış varsayma; gördüğün bulguları açıkça tarif et.

Analizi aşağıdaki yapılandırılmış formatta Türkçe olarak sun:

**GENEL DEĞERLENDİRME:**
- Değerlendirme: [Normal/Anormal/Belirsiz/Dikkat Gerektiriyor]
- Güven: [0-100%]
- Aciliyet: [Düşük/Orta/Yüksek/Kritik]

**BULGULAR:**
- Görülen anormallikleri, lezyonları veya dikkat çeken özellikleri listele
- Mümkünse konum, boyut, renk, doku ve karakteristik bilgisi ekle
- Görüntü kalitesi değerlendirmesini belirt

**ÖNERİLER:**
- Gerekli acil adımlar
- Takip önerileri
- Ek görüntüleme veya test önerileri
- Veteriner konsültasyonu önerileri

Analizini tıbbi görüntüleme en iyi uygulamaları ve güncel klinik kılavuzlara dayandır. Önerilerinde net, uygulanabilir ve Türkçe ol.`;
  }

  private estimateTokens(text: string): number {
    // Rough estimation: 1 token is about 4 Latin characters.
    return Math.ceil(text.length / 4);
  }

  private async readEndpointJson(response: Response): Promise<any> {
    try {
      return await response.json();
    } catch {
      return null;
    }
  }

  private getEndpointError(data: any, response: Response, fallback: string) {
    return (
      data?.error?.message ||
      data?.error ||
      data?.message ||
      response.statusText ||
      fallback
    );
  }

  private createFallbackAIResponse(modelUsed: string, reason: string): AIResponse {
    return {
      success: true,
      content: [
        'AI servisi şu anda gerçek zamanlı yanıt üretemedi. Güvenli yerel değerlendirme gösteriliyor.',
        '',
        'Klinik verileri gözden geçirin, yüksek riskli kayıtları önceliklendirin ve kararları yetkili veteriner hekim değerlendirmesiyle kesinleştirin.',
        '',
        `Teknik not: ${reason.replace(/\s+/g, ' ').trim().slice(0, 240)}`
      ].join('\n'),
      error: reason,
      modelUsed,
      tokensUsed: 0,
      responseTime: 0,
      cost: 0,
      fallback: true
    };
  }

  async testModelConnection(modelId: string): Promise<boolean> {
    try {
      const response = await this.generateText({
        prompt: 'Bağlantı testi - yalnızca "OK" yanıtını ver',
        modelId,
        maxTokens: 10,
        temperature: 0
      });
      return response.success;
    } catch {
      return false;
    }
  }
}

export const aiService = new AIService();
