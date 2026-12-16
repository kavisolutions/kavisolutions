import { IsEmail, IsOptional, IsString, MaxLength, MinLength } from "class-validator";

/* Public CSR wing partnership / NGO / fellow enquiry. First contact only. */
export class CreateCsrEnquiryDto {
  @IsString()
  @MinLength(2)
  @MaxLength(120)
  name!: string;

  @IsEmail()
  @MaxLength(200)
  email!: string;

  @IsString()
  @MinLength(6)
  @MaxLength(30)
  phone!: string;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  organisation?: string;

  @IsOptional()
  @IsString()
  @MaxLength(80)
  role?: string;

  @IsOptional()
  @IsString()
  @MaxLength(160)
  focusArea?: string;

  @IsString()
  @MinLength(10)
  @MaxLength(2000)
  message!: string;
}
