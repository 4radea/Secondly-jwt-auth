import { Test, TestingModule } from '@nestjs/testing';
import { ConflictException, NotFoundException } from '@nestjs/common';
import { ProdukService } from './produk.service.js';
import { PrismaService } from '../prisma/prisma.service.js';

describe('ProdukService', () => {
  let service: ProdukService;

  const prisma = {
    produk: {
      findFirst: vi.fn(),
      findMany: vi.fn(),
      findUnique: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
      count: vi.fn(),
      aggregate: vi.fn(),
    },
  };

  beforeEach(async () => {
    vi.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      providers: [ProdukService, { provide: PrismaService, useValue: prisma }],
    }).compile();

    service = module.get<ProdukService>(ProdukService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('findAll mengembalikan data dari Prisma', async () => {
    const data = [{ id: 1, nama: 'Laptop Bekas' }];
    prisma.produk.findMany.mockResolvedValue(data);

    await expect(service.findAll()).resolves.toEqual(data);
  });

  it('findOne melempar NotFoundException jika produk tidak ada', async () => {
    prisma.produk.findUnique.mockResolvedValue(null);

    await expect(service.findOne(99)).rejects.toBeInstanceOf(NotFoundException);
  });

  it('create melempar ConflictException jika nama sudah dipakai', async () => {
    prisma.produk.findFirst.mockResolvedValue({ id: 1, nama: 'Laptop Bekas' });

    await expect(
      service.create({
        nama: 'Laptop Bekas',
        kategori: 'Elektronik',
        harga: 3500000,
        kondisi: 'Bekas - Baik',
      }),
    ).rejects.toBeInstanceOf(ConflictException);
  });

  it('remove menghapus produk lewat Prisma', async () => {
    prisma.produk.findUnique.mockResolvedValue({
      id: 2,
      nama: 'Sepatu Sneakers',
    });
    prisma.produk.delete.mockResolvedValue({ id: 2 });

    await expect(service.remove(2)).resolves.toEqual({
      message: 'Produk "Sepatu Sneakers" berhasil dihapus.',
    });
    expect(prisma.produk.delete).toHaveBeenCalledWith({ where: { id: 2 } });
  });
});
