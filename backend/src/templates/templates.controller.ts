import { Body, Controller, Delete, Get, HttpCode, HttpStatus, Param, Patch, Post, Put, Query } from '@nestjs/common';
import { Role } from '@prisma/client';
import { Roles } from '../common/decorators/roles.decorator';
import { Public } from '../common/decorators/public.decorator';
import { TemplatesService } from './templates.service';
import {
  CatalogQueryDto, CreateCategoryDto, CreateTemplateDto, SaveStructureDto, TemplateQueryDto, TemplateStatusDto, UpdateCategoryDto, UpdateTemplateDto,
} from './dto';

/** Template catalogue — public (free live preview, no sign-in). Only PUBLISHED templates are visible here. */
@Public()
@Controller()
export class TemplatesController {
  constructor(private readonly templates: TemplatesService) {}

  @Get('templates')
  list(@Query() q: CatalogQueryDto) {
    return this.templates.listCatalog(q);
  }

  /** Full website preview of a published template (sample data). */
  @Get('templates/:id')
  get(@Param('id') id: string) {
    return this.templates.getCatalogTemplate(id);
  }

  @Get('categories')
  categories() {
    return this.templates.listActiveCategories();
  }
}

/** Template library + builder + categories. ADMIN only (enforced by the global RolesGuard). */
@Roles(Role.ADMIN)
@Controller('admin')
export class AdminTemplatesController {
  constructor(private readonly templates: TemplatesService) {}

  // ----------------------------------------------------------- categories
  @Get('categories')
  categories() {
    return this.templates.listAllCategories();
  }

  @Post('categories')
  createCategory(@Body() dto: CreateCategoryDto) {
    return this.templates.createCategory(dto);
  }

  @Patch('categories/:id')
  updateCategory(@Param('id') id: string, @Body() dto: UpdateCategoryDto) {
    return this.templates.updateCategory(id, dto);
  }

  @Delete('categories/:id')
  @HttpCode(HttpStatus.NO_CONTENT)
  deleteCategory(@Param('id') id: string) {
    return this.templates.deleteCategory(id);
  }

  // ------------------------------------------------------------ templates
  @Get('templates')
  list(@Query() q: TemplateQueryDto) {
    return this.templates.listTemplates(q);
  }

  @Post('templates')
  create(@Body() dto: CreateTemplateDto) {
    return this.templates.createTemplate(dto);
  }

  @Get('templates/:id')
  get(@Param('id') id: string) {
    return this.templates.getTemplate(id);
  }

  @Patch('templates/:id')
  update(@Param('id') id: string, @Body() dto: UpdateTemplateDto) {
    return this.templates.updateTemplate(id, dto);
  }

  /** Builder: replace sections + field definitions in one transaction. */
  @Put('templates/:id/structure')
  saveStructure(@Param('id') id: string, @Body() dto: SaveStructureDto) {
    return this.templates.saveStructure(id, dto);
  }

  /** Publish / deactivate / archive / back to draft. */
  @Patch('templates/:id/status')
  setStatus(@Param('id') id: string, @Body() dto: TemplateStatusDto) {
    return this.templates.setStatus(id, dto.status);
  }

  @Post('templates/:id/duplicate')
  duplicate(@Param('id') id: string) {
    return this.templates.duplicate(id);
  }

  @Get('templates/:id/preview')
  preview(@Param('id') id: string) {
    return this.templates.previewTemplate(id);
  }

  @Delete('templates/:id')
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(@Param('id') id: string) {
    return this.templates.deleteTemplate(id);
  }
}
