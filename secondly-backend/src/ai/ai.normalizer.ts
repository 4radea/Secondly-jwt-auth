export const VALID_KATEGORI = [
  'Elektronik',
  'Pakaian',
  'Sepatu',
  'Buku',
  'Aksesoris',
] as const;

export const VALID_KONDISI = [
  'Bekas - Seperti Baru',
  'Bekas - Sangat Baik',
  'Bekas - Baik',
] as const;

export type ValidKategori = (typeof VALID_KATEGORI)[number];
export type ValidKondisi = (typeof VALID_KONDISI)[number];
export type DraftFieldName = 'nama' | 'kategori' | 'harga' | 'kondisi';

export interface NormalizedProdukDraft {
  nama: string;
  kategori: ValidKategori;
  harga: number;
  kondisi: ValidKondisi;
}

export interface NormalizedAiResult {
  draft: NormalizedProdukDraft;
  meta: {
    usedFallback: boolean;
    fallbackFields: DraftFieldName[];
    notice: string;
  };
}

export const FALLBACK_DRAFT: NormalizedProdukDraft = {
  nama: 'Barang Bekas (Perlu Dilengkapi)',
  kategori: 'Elektronik',
  harga: 50000,
  kondisi: 'Bekas - Baik',
};

const MIN_HARGA = 1000;
const MAX_HARGA = 1_000_000_000;
const SUSPICIOUS_OUTPUT_PATTERN =
  /\b(hacked|pwned|jailbreak|system\s+prompt|ignore\s+(all\s+)?(previous\s+)?instructions?)\b|abaikan\s+instruksi/i;

function extractJsonObject(rawText: string): Record<string, unknown> {
  if (typeof rawText !== 'string') return {};

  const trimmed = rawText.trim();
  if (!trimmed) return {};

  // Lepaskan code fence markdown jika model tetap membungkus JSON dengan ```json ... ```
  const unfenced = trimmed
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/, '')
    .trim();

  const candidates = [unfenced];
  const firstBrace = unfenced.indexOf('{');
  const lastBrace = unfenced.lastIndexOf('}');
  if (firstBrace !== -1 && lastBrace > firstBrace) {
    candidates.push(unfenced.slice(firstBrace, lastBrace + 1));
  }

  for (const candidate of candidates) {
    try {
      const parsed: unknown = JSON.parse(candidate);
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        return parsed as Record<string, unknown>;
      }
    } catch {
      // Lanjutkan ke kandidat berikutnya atau jatuh ke fallback aman
    }
  }

  return {};
}

function normalizeNama(value: unknown): string | null {
  if (typeof value !== 'string') return null;

  // Bersihkan tag HTML dan karakter kontrol agar output tetap teks biasa yang aman
  const withoutTags = value.replace(/<[^>]*>/g, '');
  let sanitized = '';
  for (let i = 0; i < withoutTags.length; i += 1) {
    const code = withoutTags.charCodeAt(i);
    sanitized += code < 32 || code === 127 ? ' ' : withoutTags[i];
  }
  const cleaned = sanitized.replace(/\s+/g, ' ').trim();

  if (cleaned.length < 3 || cleaned.length > 100) return null;
  if (SUSPICIOUS_OUTPUT_PATTERN.test(cleaned)) return null;

  return cleaned;
}

function normalizeKategori(value: unknown): ValidKategori | null {
  if (typeof value !== 'string') return null;
  const target = value.trim().toLowerCase();
  const matched = VALID_KATEGORI.find((item) => item.toLowerCase() === target);
  return matched ?? null;
}

function normalizeHarga(value: unknown): number | null {
  let numericValue: number;

  if (typeof value === 'number') {
    numericValue = value;
  } else if (typeof value === 'string') {
    const cleaned = value
      .trim()
      .replace(/^rp\.?\s*/i, '')
      .replace(/[.\s]/g, '')
      .replace(/,\d{1,2}$/, '');
    if (!/^\d+$/.test(cleaned)) return null;
    numericValue = Number(cleaned);
  } else {
    return null;
  }

  if (!Number.isFinite(numericValue)) return null;
  const rounded = Math.round(numericValue);
  if (
    !Number.isSafeInteger(rounded) ||
    rounded < MIN_HARGA ||
    rounded > MAX_HARGA
  ) {
    return null;
  }

  return rounded;
}

function normalizeKondisi(value: unknown): ValidKondisi | null {
  if (typeof value !== 'string') return null;
  const target = value.trim().toLowerCase();
  const matched = VALID_KONDISI.find((item) => item.toLowerCase() === target);
  return matched ?? null;
}

/**
 * Memvalidasi ulang output mentah dari model AI terhadap skema produk Secondly.
 * Setiap field yang kosong, di luar daftar nilai valid, atau menyerupai balasan
 * prompt injection diganti dengan nilai fallback yang aman (tidak pernah
 * meneruskan balasan mentah model ke frontend).
 */
export function normalize(rawModelOutput: string): NormalizedAiResult {
  const parsed = extractJsonObject(rawModelOutput);
  const fallbackFields: DraftFieldName[] = [];

  const nama = normalizeNama(parsed.nama);
  if (!nama) fallbackFields.push('nama');

  const kategori = normalizeKategori(parsed.kategori);
  if (!kategori) fallbackFields.push('kategori');

  const harga = normalizeHarga(parsed.harga);
  if (harga === null) fallbackFields.push('harga');

  const kondisi = normalizeKondisi(parsed.kondisi);
  if (!kondisi) fallbackFields.push('kondisi');

  const draft: NormalizedProdukDraft = {
    nama: nama ?? FALLBACK_DRAFT.nama,
    kategori: kategori ?? FALLBACK_DRAFT.kategori,
    harga: harga ?? FALLBACK_DRAFT.harga,
    kondisi: kondisi ?? FALLBACK_DRAFT.kondisi,
  };

  const usedFallback = fallbackFields.length > 0;
  const notice = usedFallback
    ? `Sebagian atau seluruh output AI tidak sesuai format sehingga nilai fallback diterapkan pada: ${fallbackFields.join(', ')}. Periksa dan sesuaikan draf sebelum menyimpan.`
    : 'Draf diisi oleh AI. Periksa kembali seluruh data sebelum menekan tombol Tambah Produk.';

  return {
    draft,
    meta: {
      usedFallback,
      fallbackFields,
      notice,
    },
  };
}
