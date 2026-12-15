import { Test, TestingModule } from '@nestjs/testing';
import { ConflictException, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import bcrypt from 'bcrypt';
import { AuthService } from './auth.service.js';
import { PrismaService } from '../prisma/prisma.service.js';

describe('AuthService', () => {
  let service: AuthService;

  const prisma = {
    user: {
      findUnique: vi.fn(),
      create: vi.fn(),
    },
  };

  const jwtService = {
    signAsync: vi.fn(),
  };

  beforeEach(async () => {
    vi.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: PrismaService, useValue: prisma },
        { provide: JwtService, useValue: jwtService },
      ],
    }).compile();

    service = module.get<AuthService>(AuthService);
  });

  it('register melakukan hash password dengan bcrypt dan tidak mengembalikan password', async () => {
    prisma.user.findUnique.mockResolvedValue(null);
    prisma.user.create.mockImplementation(async ({ data }) => ({
      id: 1,
      nama: data.nama,
      email: data.email,
      createdAt: new Date(),
    }));

    const result = await service.register({
      nama: 'Budi Santoso',
      email: 'Budi@Example.com',
      password: 'password123',
    });

    const createCall = prisma.user.create.mock.calls[0][0];
    expect(createCall.data.email).toBe('budi@example.com');
    expect(createCall.data.password).not.toBe('password123');
    expect(createCall.data.password).toMatch(/^\$2[aby]\$/);
    await expect(
      bcrypt.compare('password123', createCall.data.password),
    ).resolves.toBe(true);
    expect(result.user).not.toHaveProperty('password');
  });

  it('register melempar ConflictException jika email sudah terdaftar', async () => {
    prisma.user.findUnique.mockResolvedValue({
      id: 1,
      email: 'budi@example.com',
    });

    await expect(
      service.register({
        nama: 'Budi',
        email: 'budi@example.com',
        password: 'password123',
      }),
    ).rejects.toBeInstanceOf(ConflictException);
  });

  it('login mengembalikan accessToken jika email dan password benar', async () => {
    const hash = await bcrypt.hash('rahasia123', 10);
    prisma.user.findUnique.mockResolvedValue({
      id: 1,
      nama: 'Aradea Demo',
      email: 'demo@secondly.id',
      password: hash,
    });
    jwtService.signAsync.mockResolvedValue('jwt.token.contoh');

    const result = await service.login({
      email: 'demo@secondly.id',
      password: 'rahasia123',
    });

    expect(result.accessToken).toBe('jwt.token.contoh');
    expect(result.user).toEqual({
      id: 1,
      nama: 'Aradea Demo',
      email: 'demo@secondly.id',
    });
  });

  it('login melempar UnauthorizedException jika password salah', async () => {
    const hash = await bcrypt.hash('rahasia123', 10);
    prisma.user.findUnique.mockResolvedValue({
      id: 1,
      nama: 'Aradea Demo',
      email: 'demo@secondly.id',
      password: hash,
    });

    await expect(
      service.login({
        email: 'demo@secondly.id',
        password: 'salahpassword',
      }),
    ).rejects.toBeInstanceOf(UnauthorizedException);
  });
});
