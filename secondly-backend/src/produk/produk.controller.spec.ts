import { Test, TestingModule } from '@nestjs/testing';
import { JwtService } from '@nestjs/jwt';
import { ProdukController } from './produk.controller.js';
import { ProdukService } from './produk.service.js';
import { PrismaService } from '../prisma/prisma.service.js';

describe('ProdukController', () => {
  let controller: ProdukController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [ProdukController],
      providers: [
        ProdukService,
        { provide: PrismaService, useValue: { produk: {} } },
        { provide: JwtService, useValue: { verifyAsync: vi.fn() } },
      ],
    }).compile();

    controller = module.get<ProdukController>(ProdukController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
