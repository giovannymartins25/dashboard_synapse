import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CicloAtendimento } from '../ciclos/ciclo.entity';
import { LogsModule } from '../logs/logs.module';
import { NotificacoesModule } from '../notificacoes/notificacoes.module';
import { Paciente } from '../pacientes/paciente.entity';
import { Ubs } from '../ubs/ubs.entity';
import { Usuario } from '../usuarios/usuario.entity';
import { Exame } from './exame.entity';
import { ExamesController } from './exames.controller';
import { ExamesService } from './exames.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([Exame, CicloAtendimento, Paciente, Ubs, Usuario]),
    LogsModule,
    NotificacoesModule,
  ],
  controllers: [ExamesController],
  providers: [ExamesService],
})
export class ExamesModule {}
