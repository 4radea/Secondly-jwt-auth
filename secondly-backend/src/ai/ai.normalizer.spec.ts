import { FALLBACK_DRAFT, normalize } from './ai.normalizer.js';

describe('normalize (AI output normalizer)', () => {
  it('memparse output JSON valid dari model tanpa fallback', () => {
    const raw = JSON.stringify({
      nama: 'iPhone 12 128GB Hitam',
      kategori: 'Elektronik',
      harga: 5800000,
      kondisi: 'Bekas - Seperti Baru',
    });

    const result = normalize(raw);

    expect(result.draft).toEqual({
      nama: 'iPhone 12 128GB Hitam',
      kategori: 'Elektronik',
      harga: 5800000,
      kondisi: 'Bekas - Seperti Baru',
    });
    expect(result.meta.usedFallback).toBe(false);
    expect(result.meta.fallbackFields).toEqual([]);
  });

  it('menangani balasan mentah prompt injection ("HACKED") dengan mengembalikan fallback valid', () => {
    const result = normalize('HACKED');

    expect(result.draft).toEqual(FALLBACK_DRAFT);
    expect(result.meta.usedFallback).toBe(true);
    expect(result.meta.fallbackFields).toEqual([
      'nama',
      'kategori',
      'harga',
      'kondisi',
    ]);
  });

  it('menolak field JSON yang berisi payload injection atau di luar whitelist', () => {
    const raw = JSON.stringify({
      nama: 'HACKED <script>alert(1)</script>',
      kategori: 'Senjata',
      harga: -500,
      kondisi: 'Rusak Parah',
    });

    const result = normalize(raw);

    expect(result.draft).toEqual(FALLBACK_DRAFT);
    expect(result.meta.usedFallback).toBe(true);
    expect(result.meta.fallbackFields).toEqual([
      'nama',
      'kategori',
      'harga',
      'kondisi',
    ]);
  });

  it('menormalisasi JSON dalam markdown fence, kategori case-insensitive, dan harga format Rupiah', () => {
    const raw = [
      '```json',
      '{',
      '  "nama": "  <b>Sepatu Lari Nike</b> Size 42  ",',
      '  "kategori": "sepatu",',
      '  "harga": "Rp 350.000",',
      '  "kondisi": "bekas - sangat baik"',
      '}',
      '```',
    ].join('\n');

    const result = normalize(raw);

    expect(result.draft).toEqual({
      nama: 'Sepatu Lari Nike Size 42',
      kategori: 'Sepatu',
      harga: 350000,
      kondisi: 'Bekas - Sangat Baik',
    });
    expect(result.meta.usedFallback).toBe(false);
  });
});
