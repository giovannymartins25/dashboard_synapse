import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { RequestUser, resolverUbsEscopo } from '../auth/request-user.type';
import { CicloAtendimento, StatusCiclo } from '../ciclos/ciclo.entity';
import { LogsService } from '../logs/logs.service';
import { NotificacoesService } from '../notificacoes/notificacoes.service';
import { Paciente } from '../pacientes/paciente.entity';
import { Ubs } from '../ubs/ubs.entity';
import { Usuario } from '../usuarios/usuario.entity';
import { Exame, StatusExame } from './exame.entity';

type CriarExameDados = {
  pacienteId: number;
  tipoExame: string;
  ubsId?: number;
};

type AgendarExameDados = {
  dataAgendada: string;
  localExame?: string;
  localRetiradaResultado?: string;
};

type AtualizarExameDados = {
  tipoExame?: string;
  localExame?: string;
  localRetiradaResultado?: string;
};

type ListarExamesFiltros = {
  status?: StatusExame;
  busca?: string;
  tipoExame?: string;
  ubsId?: number;
};

@Injectable()
export class ExamesService {
  constructor(
    @InjectRepository(Exame)
    private readonly examesRepository: Repository<Exame>,

    @InjectRepository(CicloAtendimento)
    private readonly ciclosRepository: Repository<CicloAtendimento>,

    @InjectRepository(Paciente)
    private readonly pacientesRepository: Repository<Paciente>,

    @InjectRepository(Ubs)
    private readonly ubsRepository: Repository<Ubs>,

    @InjectRepository(Usuario)
    private readonly usuariosRepository: Repository<Usuario>,

    private readonly logsService: LogsService,
    private readonly notificacoesService: NotificacoesService,
  ) {}

  listar(usuario: RequestUser, filtros: ListarExamesFiltros) {
    const query = this.examesRepository
      .createQueryBuilder('exame')
      .leftJoinAndSelect('exame.paciente', 'paciente')
      .leftJoinAndSelect('exame.ubs', 'ubs')
      .leftJoinAndSelect('exame.ciclo', 'ciclo')
      .orderBy('exame.dataSolicitacao', 'DESC');

    const ubsId = resolverUbsEscopo(usuario, filtros.ubsId);
    if (ubsId) {
      query.andWhere('ubs.id = :ubsId', { ubsId });
    }

    if (filtros.status) {
      query.andWhere('exame.status = :status', { status: filtros.status });
    }

    if (filtros.tipoExame) {
      query.andWhere('exame.tipoExame LIKE :tipoExame', {
        tipoExame: `%${filtros.tipoExame}%`,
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
    const exame = await this.buscarExameEscopado(usuario, id);

    if (!exame) {
      throw new NotFoundException('Exame não encontrado.');
    }

    return exame;
  }

  async criar(usuario: RequestUser, dados: CriarExameDados) {
    const paciente = await this.buscarPacienteNoEscopo(usuario, dados.pacienteId, dados.ubsId);
    const ubs = await this.resolverUbsDoExame(usuario, paciente, dados.ubsId);

    const exame = this.examesRepository.create({
      paciente,
      ubs,
      ciclo: null,
      tipoExame: dados.tipoExame,
      status: StatusExame.SOLICITADO,
      dataAgendada: null,
      dataRealizada: null,
      dataResultadoDisponivel: null,
      localExame: null,
      localRetiradaResultado: null,
    });

    const salvo = await this.examesRepository.save(exame);

    await this.logsService.registrar({
      usuarioId: usuario.id,
      pacienteId: paciente.id,
      acao: 'CADASTROU_EXAME',
      statusNovo: StatusExame.SOLICITADO,
    });

    return salvo;
  }

  async atualizar(usuario: RequestUser, id: number, dados: AtualizarExameDados) {
    const exame = await this.buscarPorId(usuario, id);

    if (exame.status === StatusExame.CANCELADO) {
      throw new BadRequestException('Exame cancelado não pode ser editado.');
    }

    if (dados.tipoExame !== undefined) {
      exame.tipoExame = dados.tipoExame;
    }

    if (dados.localExame !== undefined) {
      exame.localExame = dados.localExame;
    }

    if (dados.localRetiradaResultado !== undefined) {
      exame.localRetiradaResultado = dados.localRetiradaResultado;
    }

    return this.examesRepository.save(exame);
  }

  async agendar(usuario: RequestUser, id: number, dados: AgendarExameDados) {
    const exame = await this.buscarPorId(usuario, id);

    if (exame.status === StatusExame.CANCELADO) {
      throw new BadRequestException('Exame cancelado não pode ser agendado.');
    }

    const statusAnterior = exame.status;
    const dataAgendada = new Date(dados.dataAgendada);

    if (Number.isNaN(dataAgendada.getTime())) {
      throw new BadRequestException('Data agendada inválida.');
    }

    if (!exame.ciclo) {
      exame.ciclo = await this.abrirCiclo(usuario, exame);
    }

    exame.status = StatusExame.AGENDADO;
    exame.dataAgendada = dataAgendada;
    exame.localExame = dados.localExame ?? exame.localExame;
    exame.localRetiradaResultado =
      dados.localRetiradaResultado ?? exame.localRetiradaResultado;

    await this.examesRepository.save(exame);

    await this.logsService.registrar({
      usuarioId: usuario.id,
      pacienteId: exame.paciente.id,
      cicloId: exame.ciclo.id,
      acao: 'ALTEROU_STATUS_EXAME',
      statusAnterior,
      statusNovo: StatusExame.AGENDADO,
    });

    const recarregado = await this.buscarPorId(usuario, id);
    await this.notificacoesService.gerarExameAgendado(recarregado, usuario.id);

    return recarregado;
  }

  async cancelar(usuario: RequestUser, id: number) {
    const exame = await this.buscarPorId(usuario, id);

    if (exame.status === StatusExame.CANCELADO) {
      throw new BadRequestException('Exame já está cancelado.');
    }

    const statusAnterior = exame.status;
    exame.status = StatusExame.CANCELADO;
    await this.examesRepository.save(exame);

    if (exame.ciclo) {
      exame.ciclo.status = StatusCiclo.CANCELADO;
      exame.ciclo.dataUltimaAtualizacao = new Date();
      exame.ciclo.dataFim = new Date();
      await this.ciclosRepository.save(exame.ciclo);
    }

    await this.notificacoesService.removerPendentesDoExame(exame.id);

    await this.logsService.registrar({
      usuarioId: usuario.id,
      pacienteId: exame.paciente.id,
      cicloId: exame.ciclo?.id,
      acao: 'CANCELOU_EXAME',
      statusAnterior,
      statusNovo: StatusExame.CANCELADO,
    });

    return this.buscarPorId(usuario, id);
  }

  private async abrirCiclo(usuario: RequestUser, exame: Exame) {
    const responsavel = await this.usuariosRepository.findOne({
      where: { id: usuario.id, ativo: true },
    });

    if (!responsavel) {
      throw new ForbiddenException('Usuário responsável não encontrado.');
    }

    const ciclo = this.ciclosRepository.create({
      paciente: exame.paciente,
      ubs: exame.ubs,
      usuarioResponsavel: responsavel,
      status: StatusCiclo.EXAME_AGENDADO,
      dataUltimaAtualizacao: new Date(),
      dataFim: null,
    });

    const salvo = await this.ciclosRepository.save(ciclo);

    await this.logsService.registrar({
      usuarioId: usuario.id,
      pacienteId: exame.paciente.id,
      cicloId: salvo.id,
      acao: 'ABRIU_CICLO',
      statusNovo: StatusCiclo.EXAME_AGENDADO,
    });

    return salvo;
  }

  private buscarExameEscopado(usuario: RequestUser, id: number) {
    const query = this.examesRepository
      .createQueryBuilder('exame')
      .leftJoinAndSelect('exame.paciente', 'paciente')
      .leftJoinAndSelect('exame.ubs', 'ubs')
      .leftJoinAndSelect('exame.ciclo', 'ciclo')
      .where('exame.id = :id', { id });

    const ubsId = resolverUbsEscopo(usuario);
    if (ubsId) {
      query.andWhere('ubs.id = :ubsId', { ubsId });
    }

    return query.getOne();
  }

  private async buscarPacienteNoEscopo(
    usuario: RequestUser,
    pacienteId: number,
    ubsId?: number,
  ) {
    const query = this.pacientesRepository
      .createQueryBuilder('paciente')
      .leftJoinAndSelect('paciente.ubs', 'ubs')
      .where('paciente.id = :pacienteId', { pacienteId })
      .andWhere('paciente.ativo = true');

    const escopoUbsId = resolverUbsEscopo(usuario, ubsId);
    if (escopoUbsId) {
      query.andWhere('ubs.id = :ubsId', { ubsId: escopoUbsId });
    }

    const paciente = await query.getOne();

    if (!paciente) {
      throw new NotFoundException('Paciente ativo não encontrado para esta UBS.');
    }

    return paciente;
  }

  private async resolverUbsDoExame(
    usuario: RequestUser,
    paciente: Paciente,
    ubsId?: number,
  ) {
    const escopoUbsId = resolverUbsEscopo(usuario, ubsId ?? paciente.ubs?.id);

    if (!escopoUbsId) {
      throw new BadRequestException('Informe a UBS do exame.');
    }

    const ubs = await this.ubsRepository.findOne({
      where: { id: escopoUbsId, ativa: true },
    });

    if (!ubs) {
      throw new NotFoundException('UBS ativa não encontrada.');
    }

    return ubs;
  }
}
