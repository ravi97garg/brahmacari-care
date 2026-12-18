import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';

export type HistoricalWeekDocument = HydratedDocument<HistoricalWeek>;

@Schema({ timestamps: true })
export class HistoricalWeek {
  @Prop({ required: true })
  year: number;

  @Prop({ required: true })
  month: number;

  @Prop({ required: true })
  monthKey: string; // e.g. "2026-05"

  @Prop({ required: true })
  monthLabel: string; // e.g. "May 2026"

  @Prop({ required: true })
  weekNumber: number; // 1..6

  @Prop({ required: true })
  weekLabel: string; // e.g. "May '26 W1"

  @Prop({ required: true, index: true })
  weekOrder: number; // e.g. 20260501

  @Prop({ type: Types.ObjectId, ref: 'Devotee', required: true, index: true })
  devoteeId: Types.ObjectId;

  /** Scores [Mangala Arti, Japa, Guru Puja, SB Class] in 0..100 or null */
  @Prop({ type: [Number], required: true })
  scores: (number | null)[];
}

export const HistoricalWeekSchema =
  SchemaFactory.createForClass(HistoricalWeek);
HistoricalWeekSchema.index({ weekOrder: 1, devoteeId: 1 }, { unique: true });
