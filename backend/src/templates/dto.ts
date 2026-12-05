import { PartialType } from '@nestjs/mapped-types';
import { Transform, Type } from 'class-transformer';
import {
  ArrayMaxSize, IsArray, IsBoolean, IsEnum, IsIn, IsInt, IsNotEmpty, IsObject, IsOptional, IsString, IsUUID, Matches, Max, MaxLength, Min, ValidateNested,
} from 'class-validator';
import { TemplateStatus } from '@prisma/client';
import { FIELD_TYPES, HEX_COLOR, SECTION_TYPES } from '../site/site.constants';
import { trim } from '../auth/dto/register.dto';
import { PaginationDto } from '../admin/pagination.dto';

const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const optionalTrim = ({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() || null : value);

// ------------------------------------------------------------------ categories

export class CategoryDisplayDto {
  @IsOptional() @IsString() @Matches(HEX_COLOR, { message: 'accent must be a hex colour' })
  accent?: string;

  @IsOptional() @IsString() @MaxLength(30)
  icon?: string;

  @IsOptional() @Transform(trim) @IsString() @MaxLength(80)
  tagline?: string;
}

export class CreateCategoryDto {
  @Transform(trim) @IsString() @IsNotEmpty() @MaxLength(80)
  name: string;

  @IsOptional() @IsString() @Matches(SLUG, { message: 'slug may contain lowercase letters, numbers and dashes' }) @MaxLength(80)
  slug?: string;

  @IsOptional() @Transform(trim) @IsString() @MaxLength(300)
  description?: string;

  @IsOptional() @IsBoolean()
  isActive?: boolean;

  @IsOptional() @IsInt() @Min(0)
  sortOrder?: number;

  @IsOptional() @ValidateNested() @Type(() => CategoryDisplayDto)
  display?: CategoryDisplayDto;
}
export class UpdateCategoryDto extends PartialType(CreateCategoryDto) {}

// ------------------------------------------------------------------- templates

export class CreateTemplateDto {
  @Transform(trim) @IsString() @IsNotEmpty() @MaxLength(100)
  name: string;

  @IsOptional() @IsString() @Matches(SLUG, { message: 'slug may contain lowercase letters, numbers and dashes' }) @MaxLength(100)
  slug?: string;

  @IsOptional() @Transform(optionalTrim) @IsString() @MaxLength(500)
  description?: string | null;

  @IsOptional() @Transform(optionalTrim) @IsString() @MaxLength(60)
  style?: string | null;

  @IsUUID('4', { message: 'Please choose a category' })
  categoryId: string;

  /** Validated key-by-key by the site theme rules. */
  @IsOptional() @IsObject()
  theme?: Record<string, unknown>;

  @IsOptional() @IsObject()
  settings?: Record<string, unknown>;

  @IsOptional() @Transform(optionalTrim) @IsString() @MaxLength(500)
  thumbnailUrl?: string | null;

  @IsOptional() @IsInt() @Min(0) @Max(100000)
  sortOrder?: number;

  /** Price to publish a website from this template, in whole currency units. 0 = free. */
  @IsOptional() @IsInt() @Min(0) @Max(1000000)
  price?: number;

  /** Optional starter structure: copy sections + fields from the category's starter kit. */
  @IsOptional() @IsBoolean()
  withStarterSections?: boolean;
}

export class UpdateTemplateDto extends PartialType(CreateTemplateDto) {
  /** Sample values shown in previews (validated against the field definitions). */
  @IsOptional() @IsObject()
  sampleData?: Record<string, unknown>;
}

export class TemplateStatusDto {
  @IsEnum(TemplateStatus)
  status: TemplateStatus;
}

export class TemplateQueryDto extends PaginationDto {
  @IsOptional() @Transform(({ value }) => (typeof value === 'string' ? value.trim() || undefined : value)) @IsString() @MaxLength(100)
  q?: string;

  @IsOptional() @IsUUID()
  categoryId?: string;

  @IsOptional() @IsEnum(TemplateStatus)
  status?: TemplateStatus;

  @IsOptional() @IsIn(['updated', 'created', 'name', 'popular'])
  sort?: 'updated' | 'created' | 'name' | 'popular';
}

export class CatalogQueryDto {
  @IsOptional() @IsString() @Matches(SLUG) @MaxLength(80)
  category?: string;

  @IsOptional() @Transform(({ value }) => (typeof value === 'string' ? value.trim() || undefined : value)) @IsString() @MaxLength(100)
  q?: string;
}

// ------------------------------------------------------------------- structure

export class SectionDto {
  @IsOptional() @IsUUID()
  id?: string;

  @IsIn(SECTION_TYPES)
  type: (typeof SECTION_TYPES)[number];

  @IsOptional() @Transform(optionalTrim) @IsString() @MaxLength(150)
  title?: string | null;

  @IsOptional() @Transform(optionalTrim) @IsString() @MaxLength(300)
  subtitle?: string | null;

  @IsOptional() @Transform(optionalTrim) @IsString() @MaxLength(2000)
  body?: string | null;

  @IsBoolean()
  isEnabled: boolean;

  @IsBoolean()
  customerCanHide: boolean;

  @IsOptional() @IsObject()
  config?: Record<string, unknown>;

  @IsOptional() @IsObject()
  style?: Record<string, unknown>;
}

export class FieldValidationDto {
  @IsOptional() @IsInt() @Min(0) @Max(5000)
  minLength?: number;

  @IsOptional() @IsInt() @Min(1) @Max(5000)
  maxLength?: number;

  @IsOptional() @Type(() => Number) @Min(-1e9) @Max(1e9)
  min?: number;

  @IsOptional() @Type(() => Number) @Min(-1e9) @Max(1e9)
  max?: number;
}

export class FieldDto {
  @IsString() @Matches(/^[a-zA-Z][a-zA-Z0-9_]{0,49}$/, { message: 'key must start with a letter and use letters, numbers or _' })
  key: string;

  @Transform(trim) @IsString() @IsNotEmpty() @MaxLength(80)
  label: string;

  @IsIn(FIELD_TYPES)
  type: (typeof FIELD_TYPES)[number];

  @IsOptional() @Transform(optionalTrim) @IsString() @MaxLength(50)
  groupName?: string | null;

  @IsOptional() @Transform(optionalTrim) @IsString() @MaxLength(200)
  helpText?: string | null;

  @IsOptional() @Transform(optionalTrim) @IsString() @MaxLength(150)
  placeholder?: string | null;

  @IsBoolean()
  isRequired: boolean;

  @IsBoolean()
  isEditable: boolean;

  @IsBoolean()
  isVisible: boolean;

  /** Validated against the field type by the service. */
  @IsOptional()
  defaultValue?: unknown;

  @IsOptional() @ValidateNested() @Type(() => FieldValidationDto)
  validation?: FieldValidationDto;

  @IsOptional() @IsArray() @ArrayMaxSize(40) @IsString({ each: true }) @MaxLength(80, { each: true })
  options?: string[];
}

export class SaveStructureDto {
  @IsArray() @ArrayMaxSize(40) @ValidateNested({ each: true }) @Type(() => SectionDto)
  sections: SectionDto[];

  @IsArray() @ArrayMaxSize(80) @ValidateNested({ each: true }) @Type(() => FieldDto)
  fields: FieldDto[];
}
