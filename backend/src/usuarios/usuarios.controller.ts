import {
  Body,
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { Roles } from '../auth/roles.decorator';
import { RolesGuard } from '../auth/roles.guard';
import { PerfilUsuario } from './usuario.entity';
import { UsuariosService } from './usuarios.service';

@Controller('usuarios')
export class UsuariosController {
  constructor(private readonly usuariosService: UsuariosService) {}

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(PerfilUsuario.ADMIN)
  @Get('atendentes')
  listarAtendentes(
    @Query('busca') busca?: string,
    @Query('ubsId', new ParseIntPipe({ optional: true })) ubsId?: number,
    @Query('incluirInativos') incluirInativos?: string,
  ) {
    return this.usuariosService.listarAtendentes({
      busca,
      ubsId,
      incluirInativos: incluirInativos === 'true',
    });
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(PerfilUsuario.ADMIN)
  @Post('atendentes')
  criarAtendente(
    @Body()
    body: {
      nome: string;
      email: string;
      senha: string;
      ubsId: number;
    },
  ) {
    return this.usuariosService.criarAtendente(body);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(PerfilUsuario.ADMIN)
  @Patch('atendentes/:id')
  atualizarAtendente(
    @Param('id', ParseIntPipe) id: number,
    @Body()
    body: {
      nome?: string;
      email?: string;
      senha?: string;
      ubsId?: number;
      ativo?: boolean;
    },
  ) {
    return this.usuariosService.atualizarAtendente(id, body);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(PerfilUsuario.ADMIN)
  @Patch(':id/status')
  alterarStatus(
    @Param('id', ParseIntPipe) id: number,
    @Body() body: { ativo: boolean },
  ) {
    return this.usuariosService.alterarStatus(id, body.ativo);
  }
}
