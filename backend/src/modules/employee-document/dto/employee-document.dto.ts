import { IsString, IsNotEmpty, IsOptional, IsEnum, IsDateString, IsArray, IsInt } from 'class-validator';
import { Transform } from 'class-transformer';

export enum DocumentCategory {
  ONBOARDING = 'ONBOARDING',
  KYC_IDENTITY = 'KYC_IDENTITY',
  ACADEMIC_VERIFICATION = 'ACADEMIC_VERIFICATION',
  COMPENSATION_PROGRESSION = 'COMPENSATION_PROGRESSION',
  EXIT_OFFBOARDING = 'EXIT_OFFBOARDING',
  PERFORMANCE_COMPLIANCE = 'PERFORMANCE_COMPLIANCE',
  LEGAL = 'LEGAL',
  POLICY = 'POLICY',
}

export enum ConfidentialityLevel {
  EMPLOYEE_VISIBLE = 'EMPLOYEE_VISIBLE',
  MANAGER_AND_HR = 'MANAGER_AND_HR',
  STRICTLY_CONFIDENTIAL_HR = 'STRICTLY_CONFIDENTIAL_HR',
}

export enum VerificationStatus {
  PENDING_REVIEW = 'PENDING_REVIEW',
  VERIFIED = 'VERIFIED',
  REJECTED = 'REJECTED',
  EXPIRED = 'EXPIRED',
}

export enum AcknowledgmentStatus {
  NOT_REQUIRED = 'NOT_REQUIRED',
  PENDING_ACK = 'PENDING_ACK',
  ACKNOWLEDGED = 'ACKNOWLEDGED',
  PENDING_SIGNATURE = 'PENDING_SIGNATURE',
  SIGNED = 'SIGNED',
}

export class CreateEmployeeDocumentDto {
  @IsString()
  @IsNotEmpty()
  employeeId!: string;

  @IsString()
  @IsNotEmpty()
  title!: string;

  @Transform(({ value }) => (value === '' ? undefined : value))
  @IsString()
  @IsOptional()
  description?: string;

  @IsString()
  @IsNotEmpty()
  category!: string;

  @Transform(({ value }) => (value === '' ? undefined : value))
  @IsString()
  @IsOptional()
  subCategory?: string;

  @Transform(({ value }) => (value === '' ? undefined : value))
  @IsString()
  @IsOptional()
  fileUrl?: string;

  @Transform(({ value }) => (value === '' ? undefined : value))
  @IsString()
  @IsOptional()
  fileName?: string;

  @Transform(({ value }) => (value === '' ? undefined : value))
  @IsString()
  @IsOptional()
  fileSize?: string;

  @Transform(({ value }) => (value === '' ? undefined : value))
  @IsString()
  @IsOptional()
  mimeType?: string;

  @Transform(({ value }) => (value === '' ? undefined : value))
  @IsString()
  @IsOptional()
  confidentialityLevel?: string;

  @Transform(({ value }) => (value === '' ? undefined : value))
  @IsString()
  @IsOptional()
  verificationStatus?: string;

  @Transform(({ value }) => (value === '' ? undefined : value))
  @IsDateString()
  @IsOptional()
  expiresAt?: string;

  @Transform(({ value }) => (value === '' ? undefined : value))
  @IsDateString()
  @IsOptional()
  issuedAt?: string;

  @Transform(({ value }) => (value === '' ? undefined : value))
  @IsString()
  @IsOptional()
  acknowledgmentStatus?: string;

  @Transform(({ value }) => {
    if (!value) return [];
    if (Array.isArray(value)) return value;
    if (typeof value === 'string') {
      try {
        const parsed = JSON.parse(value);
        if (Array.isArray(parsed)) return parsed;
      } catch {
        return value.split(',').map((s: string) => s.trim()).filter(Boolean);
      }
    }
    return [];
  })
  @IsArray()
  @IsOptional()
  tags?: string[];
}

export class VerifyEmployeeDocumentDto {
  @IsString()
  @IsNotEmpty()
  verificationStatus!: 'VERIFIED' | 'REJECTED';

  @IsString()
  @IsOptional()
  rejectionReason?: string;
}

export class AcknowledgeEmployeeDocumentDto {
  @IsString()
  @IsOptional()
  signature?: string;

  @IsOptional()
  agreementConfirmed?: boolean;
}
