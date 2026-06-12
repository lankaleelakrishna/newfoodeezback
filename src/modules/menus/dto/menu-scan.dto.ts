import { IsNotEmpty, IsOptional, IsString, IsBoolean } from 'class-validator';

export class MenuScanDto {
  @IsString()
  @IsNotEmpty()
  imageBase64: string;

  @IsOptional()
  @IsString()
  mimeType?: string;

  @IsOptional()
  @IsBoolean()
  persist?: boolean = true;
}