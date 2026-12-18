import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { Devotee, DevoteeSchema } from '../schemas/devotee.schema';
import { DevoteesController } from './devotees.controller';
import { DevoteesService } from './devotees.service';

@Module({
  imports: [
    MongooseModule.forFeature([{ name: Devotee.name, schema: DevoteeSchema }]),
  ],
  controllers: [DevoteesController],
  providers: [DevoteesService],
  exports: [DevoteesService, MongooseModule],
})
export class DevoteesModule {}
