import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Paciente } from '../pacientes/paciente.entity';
import { Ubs } from '../ubs/ubs.entity';
import { Usuario } from '../usuarios/usuario.entity';
import { FilaUbs } from './fila.entity';
import { FilaController } from './fila.controller';
import { FilaService } from './fila.service';

@Module({
  imports: [TypeOrmModule.forFeature([FilaUbs, Paciente, Ubs, Usuario])],
  controllers: [FilaController],
  providers: [FilaService],
})
export class FilaModule {}
