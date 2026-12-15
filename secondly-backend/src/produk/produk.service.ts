import {
  Injectable,
  NotFoundException,
  ConflictException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { CreateProdukDto } from './dto/create-produk.dto.js';
import { UpdateProdukDto } from './dto/update-produk.dto.js';
import type { Produk } from './entities/produk.entity.js';
import { PrismaService } from '../prisma/prisma.service.js';

/**
 * ProdukService — seluruh operasi CRUD kini memakai Prisma Client,
 * menggantikan array in-memory yang dipakai sejak Pekan 9.
 * Signature method tetap sama sehingga controller tidak perlu diubah.
 */
@Injectable()
export class ProdukService {
  constructor(private readonly prisma: PrismaService) {}

  async create(createProdukDto: CreateProdukDto): Promise<Produk> {
    // Error 1: ConflictException jika nama produk sudah ada (case-insensitive)
    const duplikat = await this.prisma.produk.findFirst({
      where: {
        nama: { equals: createProdukDto.nama, mode: 'insensitive' },
      },
    });
    if (duplikat) {
      throw new ConflictException(
        `Produk "${createProdukDto.nama}" sudah terdaftar di katalog!`,
      );
    }

    try {
      return await this.prisma.produk.create({
        data: {
          nama: createProdukDto.nama,
          kategori: createProdukDto.kategori,
          harga: createProdukDto.harga,
          kondisi: createProdukDto.kondisi,
          status: createProdukDto.status ?? 'Tersedia',
        },
      });
    } catch (error) {
      // Pengaman tambahan: unique constraint pada kolom nama di PostgreSQL
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        throw new ConflictException(
          `Produk "${createProdukDto.nama}" sudah terdaftar di katalog!`,
        );
      }
      throw error;
    }
  }

  findAll(): Promise<Produk[]> {
    // Produk terbaru tampil lebih dulu (dulu: daftarProduk.unshift)
    return this.prisma.produk.findMany({
      orderBy: { createdAt: 'desc' },
    });
  }

  async findOne(id: number): Promise<Produk> {
    // Error 2: NotFoundException jika ID tidak ditemukan
    const produk = await this.prisma.produk.findUnique({ where: { id } });
    if (!produk) {
      throw new NotFoundException(`Produk dengan ID ${id} tidak ditemukan!`);
    }
    return produk;
  }

  async update(id: number, updateProdukDto: UpdateProdukDto): Promise<Produk> {
    await this.findOne(id);

    // Cegah nama produk menjadi duplikat saat diubah
    if (updateProdukDto.nama) {
      const duplikat = await this.prisma.produk.findFirst({
        where: {
          nama: { equals: updateProdukDto.nama, mode: 'insensitive' },
          NOT: { id },
        },
      });
      if (duplikat) {
        throw new ConflictException(
          `Produk "${updateProdukDto.nama}" sudah terdaftar di katalog!`,
        );
      }
    }

    try {
      return await this.prisma.produk.update({
        where: { id },
        data: updateProdukDto,
      });
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        throw new ConflictException(
          `Produk "${updateProdukDto.nama}" sudah terdaftar di katalog!`,
        );
      }
      throw error;
    }
  }

  async remove(id: number): Promise<{ message: string }> {
    const terhapus = await this.findOne(id);
    await this.prisma.produk.delete({ where: { id } });
    return { message: `Produk "${terhapus.nama}" berhasil dihapus.` };
  }

  /**
   * Nilai tambah (opsional): statistik katalog memakai query lanjutan
   * Prisma (count dengan filter where + aggregate).
   */
  async statistik() {
    const [total, tersedia, terjual, harga] = await Promise.all([
      this.prisma.produk.count(),
      this.prisma.produk.count({ where: { status: 'Tersedia' } }),
      this.prisma.produk.count({ where: { status: 'Terjual' } }),
      this.prisma.produk.aggregate({
        _sum: { harga: true },
        _avg: { harga: true },
        _max: { harga: true },
        _min: { harga: true },
      }),
    ]);

    return {
      totalProduk: total,
      totalTersedia: tersedia,
      totalTerjual: terjual,
      totalNilaiKatalog: harga._sum.harga ?? 0,
      rataRataHarga: Math.round(harga._avg.harga ?? 0),
      hargaTermahal: harga._max.harga ?? 0,
      hargaTermurah: harga._min.harga ?? 0,
    };
  }
}
