import { IsEmail, IsOptional, IsString, MaxLength, MinLength } from "class-validator";

/* Public Kavi Institute enquiry / student interest form. First contact only —
   no documents, payment details or identity numbers should be sent here. */
export class CreateInstituteEnquiryDto {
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
  @MaxLength(80)
  role?: string;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  stage?: string;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  city?: string;

  @IsOptional()
  @IsString()
  @MaxLength(160)
  organisation?: string;

  @IsOptional()
  @IsString()
  @MaxLength(160)
  interestArea?: string;

  @IsString()
  @MinLength(10)
  @MaxLength(2000)
  message!: string;
}
