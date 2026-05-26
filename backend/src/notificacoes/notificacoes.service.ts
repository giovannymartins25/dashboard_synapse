import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { isAdmin, RequestUser } from '../auth/request-user.type';
import { Exame } from '../exames/exame.entity';
import { LogsService } from '../logs/logs.service';
import {
  CanalNotificacao,
  Notificacao,
  StatusEnvio,
  TipoNotificacao,
} from './notificacao.entity';

type ListarNotificacoesFiltros = {
  statusEnvio?: StatusEnvio;
  exameId?: number;
  pacienteId?: number;
  busca?: string;
};

@Injectable()
export class NotificacoesService {
  constructor(
    @InjectRepository(Notificacao)
    private readonly notificacoesRepository: Repository<Notificacao>,
    private readonly logsService: LogsService,
  ) {}

  listar(usuario: RequestUser, filtros: ListarNotificacoesFiltros) {
    const query = this.notificacoesRepository
      .createQueryBuilder('notificacao')
      .leftJoinAndSelect('notificacao.paciente', 'paciente')
      .leftJoinAndSelect('notificacao.exame', 'exame')
      .leftJoinAndSelect('paciente.ubs', 'ubs')
      .orderBy('notificacao.dataProgramada', 'DESC');

    if (!isAdmin(usuario)) {
      query.andWhere('ubs.id = :ubsId', { ubsId: usuario.ubs?.id });
    }

    if (filtros.statusEnvio) {
      query.andWhere('notificacao.statusEnvio = :statusEnvio', {
        statusEnvio: filtros.statusEnvio,
      });
    }

    if (filtros.exameId) {
      query.andWhere('exame.id = :exameId', { exameId: filtros.exameId });
    }

    if (filtros.pacienteId) {
      query.andWhere('paciente.id = :pacienteId', { pacienteId: filtros.pacienteId });
    }

    if (filtros.busca) {
      query.andWhere('(paciente.nome LIKE :busca OR paciente.cpf LIKE :busca)', {
        busca: `%${filtros.busca}%`,
      });
    }

    return query.getMany();
  }

  async gerarExameAgendado(exame: Exame, usuarioId: number) {
    if (!exame.dataAgendada) {
      return;
    }

    await this.removerPendentesDoExame(exame.id);

    await this.criarEnviada({
      exame,
      tipo: TipoNotificacao.AGENDAMENTO_EXAME,
      mensagem: `Ola, ${exame.paciente.nome}, seu exame de ${exame.tipoExame}, foi agendado no dia ${this.formatarDataHora(exame.dataAgendada)}, ${exame.localExame ?? 'local a confirmar'}.`,
      usuarioId,
    });

    await this.criarPendente({
      exame,
      tipo: TipoNotificacao.LEMBRETE_3_DIAS,
      mensagem: `Ola, ${exame.paciente.nome}, nao esqueca de comparecer para seu exame de ${exame.tipoExame}.`,
      dataProgramada: this.subtrairDias(exame.dataAgendada, 3),
    });

    await this.criarPendente({
      exame,
      tipo: TipoNotificacao.LEMBRETE_1_DIA,
      mensagem: `Amanha e o dia do seu exame de ${exame.tipoExame}, as ${this.formatarHora(exame.dataAgendada)}.`,
      dataProgramada: this.subtrairDias(exame.dataAgendada, 1),
    });
  }

  async gerarExameConcluido(exame: Exame, usuarioId: number) {
    await this.criarEnviada({
      exame,
      tipo: TipoNotificacao.EXAME_CONCLUIDO,
      mensagem: `Ola ${exame.paciente.nome}, voce concluiu seu exame! Iremos te notificar quando o resultado estiver disponivel.`,
      usuarioId,
    });
  }

  async gerarResultadoDisponivel(exame: Exame, usuarioId: number) {
    await this.criarEnviada({
      exame,
      tipo: TipoNotificacao.RESULTADO_DISPONIVEL,
      mensagem: `Ola ${exame.paciente.nome}, o resultado do seu exame ja esta disponivel, venha buscar em ${exame.localRetiradaResultado ?? 'sua UBS'}.`,
      usuarioId,
    });
  }

  removerPendentesDoExame(exameId: number) {
    return this.notificacoesRepository
      .createQueryBuilder()
      .delete()
      .from(Notificacao)
      .where('exame_id = :exameId', { exameId })
      .andWhere('status_envio = :status', { status: StatusEnvio.PENDENTE })
      .execute();
  }

  private async criarEnviada(dados: {
    exame: Exame;
    tipo: TipoNotificacao;
    mensagem: string;
    usuarioId: number;
  }) {
    const notificacao = this.notificacoesRepository.create({
      paciente: dados.exame.paciente,
      exame: dados.exame,
      tipo: dados.tipo,
      mensagem: dados.mensagem,
      canal: CanalNotificacao.WHATSAPP,
      statusEnvio: StatusEnvio.ENVIADO,
      dataProgramada: new Date(),
      dataEnvio: new Date(),
    });

    await this.notificacoesRepository.save(notificacao);

    await this.logsService.registrar({
      usuarioId: dados.usuarioId,
      pacienteId: dados.exame.paciente.id,
      cicloId: dados.exame.ciclo?.id,
      acao: 'ENVIOU_NOTIFICACAO_AUTO',
      statusNovo: dados.tipo,
    });
  }

  private criarPendente(dados: {
    exame: Exame;
    tipo: TipoNotificacao;
    mensagem: string;
    dataProgramada: Date;
  }) {
    const notificacao = this.notificacoesRepository.create({
      paciente: dados.exame.paciente,
      exame: dados.exame,
      tipo: dados.tipo,
      mensagem: dados.mensagem,
      canal: CanalNotificacao.WHATSAPP,
      statusEnvio: StatusEnvio.PENDENTE,
      dataProgramada: dados.dataProgramada,
      dataEnvio: null,
    });

    return this.notificacoesRepository.save(notificacao);
  }

  private subtrairDias(data: Date, dias: number) {
    const resultado = new Date(data);
    resultado.setDate(resultado.getDate() - dias);
    return resultado;
  }

  private formatarDataHora(data: Date) {
    return new Intl.DateTimeFormat('pt-BR', {
      dateStyle: 'short',
      timeStyle: 'short',
    }).format(data);
  }

  private formatarHora(data: Date) {
    return new Intl.DateTimeFormat('pt-BR', {
      hour: '2-digit',
      minute: '2-digit',
    }).format(data);
  }
}
