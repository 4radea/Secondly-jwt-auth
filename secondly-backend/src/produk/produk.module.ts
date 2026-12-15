import { Module } from '@nestjs/common';
import { ProdukService } from './produk.service.js';
import { ProdukController } from './produk.controller.js';
import { AuthModule } from '../auth/auth.module.js';

@Module({
  imports: [AuthModule],
  controllers: [ProdukController],
  providers: [ProdukService],
})
export class ProdukModule {}
