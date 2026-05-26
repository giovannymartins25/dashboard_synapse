import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Ubs } from './ubs.entity';

type CriarUbsDados = {
  nome: string;
  endereco: string;
  capacidadeDiaria?: number;
};

type AtualizarUbsDados = Partial<CriarUbsDados>;

@Injectable()
export class UbsService {
  constructor(
    @InjectRepository(Ubs)
    private readonly ubsRepository: Repository<Ubs>,
  ) {}

  listar(filtros: { busca?: string; incluirInativas?: boolean }) {
    const query = this.ubsRepository.createQueryBuilder('ubs').orderBy('ubs.nome', 'ASC');

    if (!filtros.incluirInativas) {
      query.andWhere('ubs.ativa = true');
    }

    if (filtros.busca) {
      query.andWhere('(ubs.nome LIKE :busca OR ubs.endereco LIKE :busca)', {
        busca: `%${filtros.busca}%`,
      });
    }

    return query.getMany();
  }

  async buscarPorId(id: number) {
    const ubs = await this.ubsRepository.findOne({ where: { id } });

    if (!ubs) {
      throw new NotFoundException('UBS não encontrada.');
    }

    return ubs;
  }

  criar(dados: CriarUbsDados) {
    const ubs = this.ubsRepository.create({
      nome: dados.nome,
      endereco: dados.endereco,
      capacidadeDiaria: dados.capacidadeDiaria ?? 0,
      ativa: true,
    });

    return this.ubsRepository.save(ubs);
  }

  async atualizar(id: number, dados: AtualizarUbsDados) {
    const ubs = await this.buscarPorId(id);

    if (dados.nome !== undefined) {
      ubs.nome = dados.nome;
    }

    if (dados.endereco !== undefined) {
      ubs.endereco = dados.endereco;
    }

    if (dados.capacidadeDiaria !== undefined) {
      ubs.capacidadeDiaria = dados.capacidadeDiaria;
    }

    return this.ubsRepository.save(ubs);
  }

  async alterarStatus(id: number, ativa: boolean) {
    const ubs = await this.buscarPorId(id);
    ubs.ativa = ativa;

    return this.ubsRepository.save(ubs);
  }
}
