import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Ubs } from '../ubs/ubs.entity';
import { Paciente } from './paciente.entity';
import { PacientesController } from './pacientes.controller';
import { PacientesService } from './pacientes.service';

@Module({
  imports: [TypeOrmModule.forFeature([Paciente, Ubs])],
  controllers: [PacientesController],
  providers: [PacientesService],
})
export class PacientesModule {}
