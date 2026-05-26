import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Exame } from '../exames/exame.entity';
import { LogAcao } from '../logs/log-acao.entity';
import { LogsModule } from '../logs/logs.module';
import { NotificacoesModule } from '../notificacoes/notificacoes.module';
import { CicloAtendimento } from './ciclo.entity';
import { CiclosController } from './ciclos.controller';
import { CiclosService } from './ciclos.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([CicloAtendimento, Exame, LogAcao]),
    LogsModule,
    NotificacoesModule,
  ],
  controllers: [CiclosController],
  providers: [CiclosService],
})
export class CiclosModule {}
