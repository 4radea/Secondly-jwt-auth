/**
 * Seed data awal Secondly:
 * - 1 akun pengguna demo (password di-hash menggunakan bcrypt)
 * - 3 produk contoh katalog barang bekas
 * Aman dijalankan berulang kali (upsert).
 *
 * Jalankan: npm run db:seed
 */
import pkg from '@prisma/client';
import bcrypt from 'bcrypt';

const { PrismaClient } = pkg;
const prisma = new PrismaClient();

const dataProdukAwal = [
  {
    nama: 'Laptop Bekas',
    kategori: 'Elektronik',
    harga: 3500000,
    kondisi: 'Bekas - Sangat Baik',
    status: 'Tersedia',
  },
  {
    nama: 'Sepatu Sneakers',
    kategori: 'Sepatu',
    harga: 250000,
    kondisi: 'Bekas - Baik',
    status: 'Tersedia',
  },
  {
    nama: 'Buku Pemrograman',
    kategori: 'Buku',
    harga: 75000,
    kondisi: 'Bekas - Baik',
    status: 'Tersedia',
  },
];

try {
  // Akun demo untuk pengujian login (password plaintext: rahasia123)
  const hashedPassword = await bcrypt.hash('rahasia123', 10);
  await prisma.user.upsert({
    where: { email: 'demo@secondly.id' },
    update: {},
    create: {
      nama: 'Aradea Demo',
      email: 'demo@secondly.id',
      password: hashedPassword,
    },
  });

  for (const item of dataProdukAwal) {
    await prisma.produk.upsert({
      where: { nama: item.nama },
      update: {},
      create: item,
    });
  }

  const [totalUser, totalProduk] = await Promise.all([
    prisma.user.count(),
    prisma.produk.count(),
  ]);
  console.log(
    `[seed] Selesai. Total users: ${totalUser}, total produk: ${totalProduk}`,
  );
  console.log('[seed] Akun demo: demo@secondly.id / rahasia123');
} catch (error) {
  console.error('[seed] Gagal mengisi data:', error);
  process.exitCode = 1;
} finally {
  await prisma.$disconnect();
}
