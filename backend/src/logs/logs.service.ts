import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CicloAtendimento } from '../ciclos/ciclo.entity';
import { Paciente } from '../pacientes/paciente.entity';
import { Usuario } from '../usuarios/usuario.entity';
import { LogAcao } from './log-acao.entity';

type RegistrarLogDados = {
  usuarioId?: number;
  pacienteId?: number;
  cicloId?: number;
  acao: string;
  statusAnterior?: string | null;
  statusNovo?: string | null;
};

type ListarLogsFiltros = {
  usuarioId?: number;
  pacienteId?: number;
  cicloId?: number;
  acao?: string;
  busca?: string;
};

@Injectable()
export class LogsService {
  constructor(
    @InjectRepository(LogAcao)
    private readonly logsRepository: Repository<LogAcao>,
  ) {}

  registrar(dados: RegistrarLogDados) {
    const log = this.logsRepository.create({
      usuario: dados.usuarioId ? ({ id: dados.usuarioId } as Usuario) : null,
      paciente: dados.pacienteId ? ({ id: dados.pacienteId } as Paciente) : null,
      ciclo: dados.cicloId ? ({ id: dados.cicloId } as CicloAtendimento) : null,
      acao: dados.acao,
      statusAnterior: dados.statusAnterior ?? null,
      statusNovo: dados.statusNovo ?? null,
    });

    return this.logsRepository.save(log);
  }

  listar(filtros: ListarLogsFiltros) {
    const query = this.logsRepository
      .createQueryBuilder('log')
      .leftJoinAndSelect('log.usuario', 'usuario')
      .leftJoinAndSelect('log.paciente', 'paciente')
      .leftJoinAndSelect('log.ciclo', 'ciclo')
      .orderBy('log.dataHora', 'DESC');

    if (filtros.usuarioId) {
      query.andWhere('usuario.id = :usuarioId', { usuarioId: filtros.usuarioId });
    }

    if (filtros.pacienteId) {
      query.andWhere('paciente.id = :pacienteId', { pacienteId: filtros.pacienteId });
    }

    if (filtros.cicloId) {
      query.andWhere('ciclo.id = :cicloId', { cicloId: filtros.cicloId });
    }

    if (filtros.acao) {
      query.andWhere('log.acao = :acao', { acao: filtros.acao });
    }

    if (filtros.busca) {
      query.andWhere(
        '(usuario.nome LIKE :busca OR paciente.nome LIKE :busca OR paciente.cpf LIKE :busca)',
        { busca: `%${filtros.busca}%` },
      );
    }

    return query.getMany();
  }
}
