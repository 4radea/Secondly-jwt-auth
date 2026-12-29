import { IsNotEmpty, IsString, MaxLength, MinLength } from 'class-validator';

export class DraftProdukAiDto {
  @IsString({ message: 'Deskripsi barang harus berupa teks.' })
  @IsNotEmpty({ message: 'Deskripsi barang tidak boleh kosong.' })
  @MinLength(5, {
    message: 'Deskripsi minimal 5 karakter agar AI dapat mengekstrak draf.',
  })
  @MaxLength(500, {
    message: 'Deskripsi maksimal 500 karakter.',
  })
  deskripsi: string;
}
