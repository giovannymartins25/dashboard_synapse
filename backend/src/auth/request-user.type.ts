import { ForbiddenException } from '@nestjs/common';
import { PerfilUsuario } from '../usuarios/usuario.entity';

export type RequestUser = {
  id: number;
  nome: string;
  email: string;
  perfil: PerfilUsuario;
  ubs: {
    id: number;
    nome: string;
  } | null;
};

export function resolverUbsEscopo(usuario: RequestUser, ubsId?: number) {
  if (usuario.perfil === PerfilUsuario.ADMIN) {
    return ubsId;
  }

  if (!usuario.ubs) {
    throw new ForbiddenException('Usuário não está vinculado a uma UBS.');
  }

  if (ubsId && ubsId !== usuario.ubs.id) {
    throw new ForbiddenException('Você só pode acessar dados da sua UBS.');
  }

  return usuario.ubs.id;
}

export function isAdmin(usuario: RequestUser) {
  return usuario.perfil === PerfilUsuario.ADMIN;
}
