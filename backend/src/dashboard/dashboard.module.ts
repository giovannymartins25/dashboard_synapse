import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CicloAtendimento } from '../ciclos/ciclo.entity';
import { Exame } from '../exames/exame.entity';
import { FilaUbs } from '../fila/fila.entity';
import { Paciente } from '../pacientes/paciente.entity';
import { Ubs } from '../ubs/ubs.entity';
import { DashboardController } from './dashboard.controller';
import { DashboardService } from './dashboard.service';

@Module({
  imports: [TypeOrmModule.forFeature([FilaUbs, CicloAtendimento, Exame, Paciente, Ubs])],
  controllers: [DashboardController],
  providers: [DashboardService],
})
export class DashboardModule {}
