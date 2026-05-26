import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Ubs } from './ubs.entity';
import { UbsController } from './ubs.controller';
import { UbsService } from './ubs.service';

@Module({
  imports: [TypeOrmModule.forFeature([Ubs])],
  controllers: [UbsController],
  providers: [UbsService],
  exports: [TypeOrmModule],
})
export class UbsModule {}