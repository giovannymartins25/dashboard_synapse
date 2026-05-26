import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Not, Repository } from 'typeorm';
import { RequestUser, resolverUbsEscopo } from '../auth/request-user.type';
import { Exame, StatusExame } from '../exames/exame.entity';
import { LogAcao } from '../logs/log-acao.entity';
import { LogsService } from '../logs/logs.service';
import { NotificacoesService } from '../notificacoes/notificacoes.service';
import { CicloAtendimento, StatusCiclo } from './ciclo.entity';

type ListarCiclosFiltros = {
  status?: StatusCiclo;
  busca?: string;
  ubsId?: number;
  incluirEncerrados?: boolean;
};

@Injectable()
export class CiclosService {
  constructor(
    @InjectRepository(CicloAtendimento)
    private readonly ciclosRepository: Repository<CicloAtendimento>,

    @InjectRepository(Exame)
    private readonly examesRepository: Repository<Exame>,

    @InjectRepository(LogAcao)
    private readonly logsRepository: Repository<LogAcao>,

    private readonly logsService: LogsService,
    private readonly notificacoesService: NotificacoesService,
  ) {}

  listar(usuario: RequestUser, filtros: ListarCiclosFiltros) {
    const query = this.ciclosRepository
      .createQueryBuilder('ciclo')
      .leftJoinAndSelect('ciclo.paciente', 'paciente')
      .leftJoinAndSelect('ciclo.ubs', 'ubs')
      .leftJoinAndSelect('ciclo.usuarioResponsavel', 'responsavel')
      .orderBy('ciclo.dataUltimaAtualizacao', 'DESC');

    const ubsId = resolverUbsEscopo(usuario, filtros.ubsId);
    if (ubsId) {
      query.andWhere('ubs.id = :ubsId', { ubsId });
    }

    if (filtros.status) {
      query.andWhere('ciclo.status = :status', { status: filtros.status });
    } else if (!filtros.incluirEncerrados) {
      query.andWhere('ciclo.status NOT IN (:...statusEncerrados)', {
        statusEncerrados: [StatusCiclo.FINALIZADO, StatusCiclo.CANCELADO],
      });
    }

    if (filtros.busca) {
      query.andWhere('(paciente.nome LIKE :busca OR paciente.cpf LIKE :busca)', {
        busca: `%${filtros.busca}%`,
      });
    }

    return query.getMany();
  }

  async buscarPorId(usuario: RequestUser, id: number) {
    const ciclo = await this.buscarCicloEscopado(usuario, id);

    if (!ciclo) {
      throw new NotFoundException('Ciclo não encontrado.');
    }

    const exames = await this.examesRepository.find({
      where: { ciclo: { id: ciclo.id } },
      order: { dataSolicitacao: 'DESC' },
    });

    const logs = await this.logsRepository.find({
      where: { ciclo: { id: ciclo.id } },
      relations: { usuario: true, paciente: true },
      order: { dataHora: 'DESC' },
    });

    return { ...ciclo, exames, logs };
  }

  concluirExame(usuario: RequestUser, id: number) {
    return this.avancarCiclo(usuario, id, StatusCiclo.EXAME_CONCLUIDO);
  }

  resultadoDisponivel(
    usuario: RequestUser,
    id: number,
    dados: { localRetiradaResultado?: string },
  ) {
    return this.avancarCiclo(
      usuario,
      id,
      StatusCiclo.RESULTADO_DISPONIVEL,
      dados.localRetiradaResultado,
    );
  }

  finalizar(usuario: RequestUser, id: number) {
    return this.avancarCiclo(usuario, id, StatusCiclo.FINALIZADO);
  }

  async cancelar(usuario: RequestUser, id: number) {
    const ciclo = await this.buscarCicloEscopado(usuario, id);

    if (!ciclo) {
      throw new NotFoundException('Ciclo não encontrado.');
    }

    const statusAnterior = ciclo.status;
    ciclo.status = StatusCiclo.CANCELADO;
    ciclo.dataUltimaAtualizacao = new Date();
    ciclo.dataFim = new Date();
    await this.ciclosRepository.save(ciclo);

    await this.logsService.registrar({
      usuarioId: usuario.id,
      pacienteId: ciclo.paciente.id,
      cicloId: ciclo.id,
      acao: 'ALTEROU_STATUS_CICLO',
      statusAnterior,
      statusNovo: StatusCiclo.CANCELADO,
    });

    return this.buscarPorId(usuario, id);
  }

  private async avancarCiclo(
    usuario: RequestUser,
    id: number,
    novoStatus: StatusCiclo,
    localRetiradaResultado?: string,
  ) {
    const ciclo = await this.buscarCicloEscopado(usuario, id);

    if (!ciclo) {
      throw new NotFoundException('Ciclo não encontrado.');
    }

    if ([StatusCiclo.FINALIZADO, StatusCiclo.CANCELADO].includes(ciclo.status)) {
      throw new BadRequestException('Ciclo já está encerrado.');
    }

    const statusAnterior = ciclo.status;
    ciclo.status = novoStatus;
    ciclo.dataUltimaAtualizacao = new Date();

    if (novoStatus === StatusCiclo.FINALIZADO) {
      ciclo.dataFim = new Date();
    }

    await this.ciclosRepository.save(ciclo);

    const exame = await this.buscarExamePrincipal(ciclo.id);
    if (exame) {
      await this.sincronizarExame(usuario, exame, novoStatus, localRetiradaResultado);
    }

    await this.logsService.registrar({
      usuarioId: usuario.id,
      pacienteId: ciclo.paciente.id,
      cicloId: ciclo.id,
      acao: novoStatus === StatusCiclo.FINALIZADO ? 'FINALIZOU_CICLO' : 'ALTEROU_STATUS_CICLO',
      statusAnterior,
      statusNovo: novoStatus,
    });

    return this.buscarPorId(usuario, id);
  }

  private async sincronizarExame(
    usuario: RequestUser,
    exame: Exame,
    statusCiclo: StatusCiclo,
    localRetiradaResultado?: string,
  ) {
    const statusAnterior = exame.status;

    if (statusCiclo === StatusCiclo.EXAME_CONCLUIDO) {
      exame.status = StatusExame.CONCLUIDO;
      exame.dataRealizada = exame.dataRealizada ?? new Date();
      await this.examesRepository.save(exame);
      await this.notificacoesService.gerarExameConcluido(exame, usuario.id);
    }

    if (statusCiclo === StatusCiclo.RESULTADO_DISPONIVEL) {
      exame.status = StatusExame.RESULTADO_DISPONIVEL;
      exame.dataResultadoDisponivel = exame.dataResultadoDisponivel ?? new Date();
      exame.localRetiradaResultado =
        localRetiradaResultado ?? exame.localRetiradaResultado;
      await this.examesRepository.save(exame);
      await this.notificacoesService.gerarResultadoDisponivel(exame, usuario.id);
    }

    if (exame.status !== statusAnterior) {
      await this.logsService.registrar({
        usuarioId: usuario.id,
        pacienteId: exame.paciente.id,
        cicloId: exame.ciclo?.id,
        acao: 'ALTEROU_STATUS_EXAME',
        statusAnterior,
        statusNovo: exame.status,
      });
    }
  }

  private buscarExamePrincipal(cicloId: number) {
    return this.examesRepository.findOne({
      where: {
        ciclo: { id: cicloId },
        status: Not(StatusExame.CANCELADO),
      },
      relations: { paciente: true, ciclo: true },
      order: { dataSolicitacao: 'DESC' },
    });
  }

  private buscarCicloEscopado(usuario: RequestUser, id: number) {
    const query = this.ciclosRepository
      .createQueryBuilder('ciclo')
      .leftJoinAndSelect('ciclo.paciente', 'paciente')
      .leftJoinAndSelect('ciclo.ubs', 'ubs')
      .leftJoinAndSelect('ciclo.usuarioResponsavel', 'responsavel')
      .where('ciclo.id = :id', { id });

    const ubsId = resolverUbsEscopo(usuario);
    if (ubsId) {
      query.andWhere('ubs.id = :ubsId', { ubsId });
    }

    return query.getOne();
  }
}
