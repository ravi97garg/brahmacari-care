import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

export type DevoteeDocument = HydratedDocument<Devotee>;

@Schema({ timestamps: true })
export class Devotee {
  @Prop({ required: true, unique: true, trim: true })
  name: string;

  @Prop({ default: 999 })
  serialNumber: number;

  @Prop({ default: true })
  isActive: boolean;

  @Prop({ trim: true, default: '' })
  notes: string;

  /** Exempt from excessive Out-of-Temple ("O") leave policy alerts */
  @Prop({ default: false })
  exemptFromOutPolicy: boolean;
}

export const DevoteeSchema = SchemaFactory.createForClass(Devotee);
DevoteeSchema.index({ serialNumber: 1, name: 1 });
