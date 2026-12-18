import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { OptionalJwtAuthGuard } from '../auth/optional-jwt.guard';
import { CreateDevoteeDto, UpdateDevoteeDto } from './devotee.dto';
import { DevoteesService } from './devotees.service';

@Controller('devotees')
export class DevoteesController {
  constructor(private readonly devoteesService: DevoteesService) {}

  @Get()
  findAll(@Query('activeOnly') activeOnly?: string) {
    return this.devoteesService.findAll(activeOnly === 'true');
  }

  @Post()
  @UseGuards(OptionalJwtAuthGuard)
  create(@Body() dto: CreateDevoteeDto) {
    return this.devoteesService.create(dto);
  }

  @Patch(':id')
  @UseGuards(OptionalJwtAuthGuard)
  update(@Param('id') id: string, @Body() dto: UpdateDevoteeDto) {
    return this.devoteesService.update(id, dto);
  }

  @Delete(':id')
  @UseGuards(OptionalJwtAuthGuard)
  remove(@Param('id') id: string) {
    return this.devoteesService.remove(id);
  }
}
