export type AIProviderFallbackOptions = {
  provider: string;
  model?: string | null;
  reason?: string;
  vision?: boolean;
};

export function createAIProviderFallback({
  provider,
  model,
  reason,
  vision = false,
}: AIProviderFallbackOptions) {
  const scope = vision ? 'görüntü analizi' : 'metin analizi';
  const guidance = vision
    ? 'Görüntüyü hasta geçmişi, fizik muayene ve gerekirse ek tetkiklerle birlikte değerlendirin. Acil veya belirsiz bulgularda yetkili veteriner hekimin klinik kararı esas alınmalıdır.'
    : 'Klinik verileri gözden geçirin, yüksek riskli kayıtları önceliklendirin ve kararları yetkili veteriner hekim değerlendirmesiyle kesinleştirin.';

  return {
    content: [
      `AI sağlayıcısı (${provider}) şu anda gerçek zamanlı ${scope} üretemedi. Güvenli yerel değerlendirme gösteriliyor.`,
      '',
      guidance,
      '',
      `Teknik not: ${normalizeFallbackReason(reason)}`,
    ].join('\n'),
    model: model || 'fallback',
    usage: null,
    finish_reason: 'fallback',
    fallback: true,
  };
}

export async function readProviderError(response: Response) {
  try {
    const errorData = await response.json();
    return (
      errorData.error?.message ||
      errorData.error ||
      errorData.message ||
      response.statusText ||
      `HTTP ${response.status}`
    );
  } catch {
    return response.statusText || `HTTP ${response.status}`;
  }
}

function normalizeFallbackReason(reason?: string) {
  if (!reason) {
    return 'Sağlayıcı yanıtı alınamadı.';
  }

  return reason.replace(/\s+/g, ' ').trim().slice(0, 240);
}
