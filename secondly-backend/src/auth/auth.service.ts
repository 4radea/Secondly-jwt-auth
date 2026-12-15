import {
  ConflictException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Prisma } from '@prisma/client';
import bcrypt from 'bcrypt';
import { PrismaService } from '../prisma/prisma.service.js';
import { RegisterDto } from './dto/register.dto.js';
import { LoginDto } from './dto/login.dto.js';
import type { JwtPayload } from './guards/jwt-auth.guard.js';

const BCRYPT_SALT_ROUNDS = 10;

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
  ) {}

  async register(registerDto: RegisterDto) {
    const email = registerDto.email.trim().toLowerCase();
    const nama = registerDto.nama.trim();

    const sudahTerdaftar = await this.prisma.user.findUnique({
      where: { email },
    });
    if (sudahTerdaftar) {
      throw new ConflictException(`Email "${email}" sudah terdaftar!`);
    }

    // Hash password memakai bcrypt (tidak pernah menyimpan plaintext ke database)
    const hashedPassword = await bcrypt.hash(
      registerDto.password,
      BCRYPT_SALT_ROUNDS,
    );

    try {
      const user = await this.prisma.user.create({
        data: {
          nama,
          email,
          password: hashedPassword,
        },
        select: {
          id: true,
          nama: true,
          email: true,
          createdAt: true,
        },
      });

      return {
        message: 'Registrasi berhasil. Silakan login.',
        user,
      };
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        throw new ConflictException(`Email "${email}" sudah terdaftar!`);
      }
      throw error;
    }
  }

  async login(loginDto: LoginDto) {
    const email = loginDto.email.trim().toLowerCase();

    const user = await this.prisma.user.findUnique({
      where: { email },
    });

    const passwordValid = user
      ? await bcrypt.compare(loginDto.password, user.password)
      : false;

    if (!user || !passwordValid) {
      throw new UnauthorizedException('Email atau password salah.');
    }

    const payload: JwtPayload = {
      sub: user.id,
      email: user.email,
      nama: user.nama,
    };

    const accessToken = await this.jwtService.signAsync(payload);

    return {
      accessToken,
      user: {
        id: user.id,
        nama: user.nama,
        email: user.email,
      },
    };
  }

  async getProfile(userId: number) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        nama: true,
        email: true,
        createdAt: true,
      },
    });

    if (!user) {
      throw new UnauthorizedException('Pengguna tidak ditemukan.');
    }

    return user;
  }
}
