import { IsBoolean, IsOptional } from "class-validator";

/* Partial update: an administrator can flip one page without having to send
   the state of the other, so a stale admin tab cannot republish something that
   was deliberately hidden elsewhere. */
export class UpdatePagesDto {
  @IsOptional()
  @IsBoolean()
  web?: boolean;

  @IsOptional()
  @IsBoolean()
  mobile?: boolean;

  @IsOptional()
  @IsBoolean()
  product?: boolean;

  @IsOptional()
  @IsBoolean()
  marketing?: boolean;

  @IsOptional()
  @IsBoolean()
  aiBlockchain?: boolean;

  @IsOptional()
  @IsBoolean()
  government?: boolean;

  @IsOptional()
  @IsBoolean()
  survey?: boolean;

  @IsOptional()
  @IsBoolean()
  financial?: boolean;

  @IsOptional()
  @IsBoolean()
  farms?: boolean;

  @IsOptional()
  @IsBoolean()
  gurukulam?: boolean;

  @IsOptional()
  @IsBoolean()
  csr?: boolean;

  @IsOptional()
  @IsBoolean()
  institute?: boolean;
}
