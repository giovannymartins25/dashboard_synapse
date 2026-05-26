import 'reflect-metadata';
import * as bcrypt from 'bcrypt';
import * as dotenv from 'dotenv';
import { DataSource } from 'typeorm';
import { Ubs } from '../ubs/ubs.entity';
import { PerfilUsuario, Usuario } from '../usuarios/usuario.entity';

dotenv.config();

const dataSource = new DataSource({
  type: 'mysql',
  host: process.env.DB_HOST || 'localhost',
  port: Number(process.env.DB_PORT || 3306),
  username: process.env.DB_USERNAME || 'saude_user',
  password: process.env.DB_PASSWORD || 'saude_password',
  database: process.env.DB_DATABASE || 'saude_inteligente',
  entities: [Ubs, Usuario],
  synchronize: true,
});

async function seed() {
  await dataSource.initialize();

  const ubsRepository = dataSource.getRepository(Ubs);
  const usuariosRepository = dataSource.getRepository(Usuario);

  let ubs = await ubsRepository.findOne({
    where: { nome: 'UBS Central' },
  });

  if (!ubs) {
    ubs = ubsRepository.create({
      nome: 'UBS Central',
      endereco: 'Rua das Flores, 100 - Centro',
      capacidadeDiaria: 80,
      ativa: true,
    });

    await ubsRepository.save(ubs);
  }

  const adminExiste = await usuariosRepository.findOne({
    where: { email: 'admin@ubs.com' },
  });

  if (!adminExiste) {
    const senhaHash = await bcrypt.hash('admin123', 10);

    const admin = usuariosRepository.create({
      nome: 'Administrador UBS',
      email: 'admin@ubs.com',
      senhaHash,
      perfil: PerfilUsuario.ADMIN,
      ubs,
      ativo: true,
    });

    await usuariosRepository.save(admin);
  }

  const atendenteExiste = await usuariosRepository.findOne({
    where: { email: 'atendente@ubs.com' },
  });

  if (!atendenteExiste) {
    const senhaHash = await bcrypt.hash('atendente123', 10);

    const atendente = usuariosRepository.create({
      nome: 'Atendente UBS',
      email: 'atendente@ubs.com',
      senhaHash,
      perfil: PerfilUsuario.ATENDENTE,
      ubs,
      ativo: true,
    });

    await usuariosRepository.save(atendente);
  }

  await dataSource.destroy();

  console.log('Seed executado com sucesso.');
  console.log('ADMIN: admin@ubs.com / admin123');
  console.log('ATENDENTE: atendente@ubs.com / atendente123');
}

seed().catch(async (error) => {
  console.error('Erro ao executar seed:', error);

  if (dataSource.isInitialized) {
    await dataSource.destroy();
  }
});