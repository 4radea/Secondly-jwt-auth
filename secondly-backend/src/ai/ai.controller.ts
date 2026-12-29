import {
  Body,
  Controller,
  HttpCode,
  HttpStatus,
  Post,
  UseGuards,
} from '@nestjs/common';
import { RateLimit } from '../common/rate-limit.guard.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { AiService } from './ai.service.js';
import { DraftProdukAiDto } from './dto/draft-produk-ai.dto.js';

/**
 * Endpoint AI untuk mengekstrak deskripsi bebas barang menjadi draf form terstruktur.
 * - Diproteksi JwtAuthGuard (wajib Authorization: Bearer <accessToken>)
 * - Dibatasi rate limit 10 req/menit per IP untuk melindungi kuota API AI
 * - Bersifat read-only terhadap database (prinsip human-in-the-loop)
 */
@Controller('ai')
@UseGuards(JwtAuthGuard)
export class AiController {
  constructor(private readonly aiService: AiService) {}

  @Post('draft-produk')
  @HttpCode(HttpStatus.OK)
  @RateLimit({ limit: 10, ttl: 60_000 })
  buatDraftProduk(@Body() dto: DraftProdukAiDto) {
    return this.aiService.buatDraftProduk(dto);
  }
}
