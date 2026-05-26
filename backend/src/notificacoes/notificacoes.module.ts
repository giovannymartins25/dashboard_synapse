import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { LogsModule } from '../logs/logs.module';
import { Exame } from '../exames/exame.entity';
import { Paciente } from '../pacientes/paciente.entity';
import { Notificacao } from './notificacao.entity';
import { NotificacoesController } from './notificacoes.controller';
import { NotificacoesService } from './notificacoes.service';

@Module({
  imports: [TypeOrmModule.forFeature([Notificacao, Exame, Paciente]), LogsModule],
  controllers: [NotificacoesController],
  providers: [NotificacoesService],
  exports: [NotificacoesService],
})
export class NotificacoesModule {}
