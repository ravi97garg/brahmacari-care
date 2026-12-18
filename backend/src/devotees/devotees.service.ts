import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import {
  fetchRecentMonthWindow,
  sortDevoteesByRecentScore,
} from '../common/recent-score.helper';
import {
  DailyAttendance,
  DailyAttendanceDocument,
} from '../schemas/daily-attendance.schema';
import { Devotee, DevoteeDocument } from '../schemas/devotee.schema';
import { CreateDevoteeDto, UpdateDevoteeDto } from './devotee.dto';

@Injectable()
export class DevoteesService {
  constructor(
    @InjectModel(Devotee.name)
    private readonly devoteeModel: Model<DevoteeDocument>,
    @InjectModel(DailyAttendance.name)
    private readonly dailyModel: Model<DailyAttendanceDocument>,
  ) {}

  async findAll(activeOnly = false) {
    const filter = activeOnly ? { isActive: true } : {};
    const [devotees, recentWindow] = await Promise.all([
      this.devoteeModel.find(filter).sort({ name: 1 }).lean(),
      fetchRecentMonthWindow(this.dailyModel),
    ]);
    return sortDevoteesByRecentScore(devotees, recentWindow.records);
  }

  async create(dto: CreateDevoteeDto) {
    const trimmed = dto.name.trim();
    const exists = await this.devoteeModel.findOne({ name: trimmed }).lean();
    if (exists) {
      throw new ConflictException(`Devotee "${trimmed}" already exists`);
    }

    let serialNumber = dto.serialNumber;
    if (serialNumber == null) {
      const last = await this.devoteeModel
        .findOne()
        .sort({ serialNumber: -1 })
        .lean();
      serialNumber = (last?.serialNumber ?? 0) + 1;
    }

    return this.devoteeModel.create({
      name: trimmed,
      serialNumber,
      isActive: dto.isActive ?? true,
      notes: dto.notes?.trim() ?? '',
      exemptFromOutPolicy: dto.exemptFromOutPolicy ?? false,
    });
  }

  async update(id: string, dto: UpdateDevoteeDto) {
    const update: Record<string, any> = {};
    if (dto.name !== undefined) update.name = dto.name.trim();
    if (dto.serialNumber !== undefined) update.serialNumber = dto.serialNumber;
    if (dto.isActive !== undefined) update.isActive = dto.isActive;
    if (dto.notes !== undefined) update.notes = dto.notes.trim();
    if (dto.exemptFromOutPolicy !== undefined) {
      update.exemptFromOutPolicy = dto.exemptFromOutPolicy;
    }

    const updated = await this.devoteeModel
      .findByIdAndUpdate(id, update, { new: true, runValidators: true })
      .lean();
    if (!updated) {
      throw new NotFoundException('Devotee not found');
    }
    return updated;
  }

  async remove(id: string) {
    const deleted = await this.devoteeModel.findByIdAndDelete(id).lean();
    if (!deleted) {
      throw new NotFoundException('Devotee not found');
    }
    return { deleted: true, id };
  }
}
