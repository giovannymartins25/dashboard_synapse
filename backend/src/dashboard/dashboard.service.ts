import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, LessThan, MoreThan, Not, Repository } from 'typeorm';
import { isAdmin, RequestUser, resolverUbsEscopo } from '../auth/request-user.type';
import { CicloAtendimento, StatusCiclo } from '../ciclos/ciclo.entity';
import { Exame, StatusExame } from '../exames/exame.entity';
import { FilaUbs, StatusFila } from '../fila/fila.entity';
import { Paciente } from '../pacientes/paciente.entity';
import { Ubs } from '../ubs/ubs.entity';

@Injectable()
export class DashboardService {
  constructor(
    @InjectRepository(FilaUbs)
    private readonly filaRepository: Repository<FilaUbs>,

    @InjectRepository(CicloAtendimento)
    private readonly ciclosRepository: Repository<CicloAtendimento>,

    @InjectRepository(Exame)
    private readonly examesRepository: Repository<Exame>,

    @InjectRepository(Paciente)
    private readonly pacientesRepository: Repository<Paciente>,

    @InjectRepository(Ubs)
    private readonly ubsRepository: Repository<Ubs>,
  ) {}

  async obterResumo(usuario: RequestUser) {
    const ubsId = resolverUbsEscopo(usuario);
    const hoje = new Date();
    hoje.setHours(0, 0, 0, 0);

    const [
      pessoasNaFila,
      pessoasEmAtendimento,
      ciclosIncompletos,
      pacientesAguardandoExame,
      resultadosDisponiveis,
      pacientesParados,
      totalPacientes,
      ciclosFinalizados,
      lotacaoPorUbs,
    ] = await Promise.all([
      this.contarFila([StatusFila.AGUARDANDO], ubsId),
      this.contarFila([StatusFila.EM_ATENDIMENTO], ubsId, hoje),
      this.contarCiclosIncompletos(ubsId),
      this.contarExames(StatusExame.SOLICITADO, ubsId),
      this.contarCiclos(StatusCiclo.RESULTADO_DISPONIVEL, ubsId),
      this.contarPacientesParados(ubsId),
      this.contarPacientes(ubsId),
      this.buscarCiclosFinalizados(ubsId),
      this.montarLotacao(usuario),
    ]);

    return {
      pessoasNaFila,
      pessoasEmAtendimento,
      ciclosIncompletos,
      pacientesAguardandoExame,
      resultadosDisponiveis,
      pacientesParados,
      totalPacientes,
      tempoMedioFechamentoHoras: this.calcularTempoMedioHoras(ciclosFinalizados),
      lotacaoPorUbs,
    };
  }

  private contarFila(status: StatusFila[], ubsId?: number, desde?: Date) {
    return this.filaRepository.count({
      where: {
        status: In(status),
        ...(ubsId ? { ubs: { id: ubsId } } : {}),
        ...(desde ? { dataEntrada: MoreThan(desde) } : {}),
      },
    });
  }

  private contarCiclos(status: StatusCiclo, ubsId?: number) {
    return this.ciclosRepository.count({
      where: {
        status,
        ...(ubsId ? { ubs: { id: ubsId } } : {}),
      },
    });
  }

  private contarCiclosIncompletos(ubsId?: number) {
    return this.ciclosRepository.count({
      where: {
        status: Not(In([StatusCiclo.FINALIZADO, StatusCiclo.CANCELADO])),
        ...(ubsId ? { ubs: { id: ubsId } } : {}),
      },
    });
  }

  private contarExames(status: StatusExame, ubsId?: number) {
    return this.examesRepository.count({
      where: {
        status,
        ...(ubsId ? { ubs: { id: ubsId } } : {}),
      },
    });
  }

  private contarPacientes(ubsId?: number) {
    return this.pacientesRepository.count({
      where: {
        ativo: true,
        ...(ubsId ? { ubs: { id: ubsId } } : {}),
      },
    });
  }

  private contarPacientesParados(ubsId?: number) {
    const limite = new Date();
    limite.setDate(limite.getDate() - 7);

    return this.ciclosRepository.count({
      where: {
        status: Not(In([StatusCiclo.FINALIZADO, StatusCiclo.CANCELADO])),
        dataUltimaAtualizacao: LessThan(limite),
        ...(ubsId ? { ubs: { id: ubsId } } : {}),
      },
    });
  }

  private buscarCiclosFinalizados(ubsId?: number) {
    return this.ciclosRepository.find({
      where: {
        status: StatusCiclo.FINALIZADO,
        ...(ubsId ? { ubs: { id: ubsId } } : {}),
      },
    });
  }

  private calcularTempoMedioHoras(ciclos: CicloAtendimento[]) {
    const duracoes = ciclos
      .filter((ciclo) => ciclo.dataFim)
      .map((ciclo) => {
        const inicio = new Date(ciclo.dataInicio).getTime();
        const fim = new Date(ciclo.dataFim as Date).getTime();
        return (fim - inicio) / 1000 / 60 / 60;
      });

    if (!duracoes.length) {
      return 0;
    }

    const total = duracoes.reduce((soma, valor) => soma + valor, 0);
    return Number((total / duracoes.length).toFixed(1));
  }

  private async montarLotacao(usuario: RequestUser) {
    const ubsList = isAdmin(usuario)
      ? await this.ubsRepository.find({ where: { ativa: true }, order: { nome: 'ASC' } })
      : usuario.ubs
        ? await this.ubsRepository.find({ where: { id: usuario.ubs.id } })
        : [];

    return Promise.all(
      ubsList.map(async (ubs) => {
        const ocupacaoAtual = await this.filaRepository.count({
          where: {
            ubs: { id: ubs.id },
            status: In([StatusFila.AGUARDANDO, StatusFila.EM_ATENDIMENTO]),
          },
        });

        return {
          ubsId: ubs.id,
          nome: ubs.nome,
          capacidadeDiaria: ubs.capacidadeDiaria,
          ocupacaoAtual,
        };
      }),
    );
  }
}
