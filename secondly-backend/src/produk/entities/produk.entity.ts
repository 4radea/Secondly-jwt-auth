import type { Produk as ProdukPrisma } from '@prisma/client';

/**
 * Tipe Produk kini mengikuti model Prisma (tabel `produk`),
 * sehingga bentuk data antara service dan database selalu konsisten.
 */
export type Produk = ProdukPrisma;
