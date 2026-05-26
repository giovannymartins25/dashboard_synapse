import {
  Body,
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import type { Request } from 'express';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RequestUser } from '../auth/request-user.type';
import { Roles } from '../auth/roles.decorator';
import { RolesGuard } from '../auth/roles.guard';
import { PerfilUsuario } from '../usuarios/usuario.entity';
import { StatusCiclo } from './ciclo.entity';
import { CiclosService } from './ciclos.service';

type RequestComUsuario = Request & { user: RequestUser };

@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(PerfilUsuario.ADMIN, PerfilUsuario.ATENDENTE)
@Controller('ciclos')
export class CiclosController {
  constructor(private readonly ciclosService: CiclosService) {}

  @Get()
  listar(
    @Req() req: RequestComUsuario,
    @Query('status') status?: StatusCiclo,
    @Query('busca') busca?: string,
    @Query('ubsId', new ParseIntPipe({ optional: true })) ubsId?: number,
    @Query('incluirEncerrados') incluirEncerrados?: string,
  ) {
    return this.ciclosService.listar(req.user, {
      status,
      busca,
      ubsId,
      incluirEncerrados: incluirEncerrados === 'true',
    });
  }

  @Get(':id')
  buscarPorId(@Req() req: RequestComUsuario, @Param('id', ParseIntPipe) id: number) {
    return this.ciclosService.buscarPorId(req.user, id);
  }

  @Patch(':id/exame-concluido')
  concluirExame(
    @Req() req: RequestComUsuario,
    @Param('id', ParseIntPipe) id: number,
  ) {
    return this.ciclosService.concluirExame(req.user, id);
  }

  @Patch(':id/resultado-disponivel')
  resultadoDisponivel(
    @Req() req: RequestComUsuario,
    @Param('id', ParseIntPipe) id: number,
    @Body() body: { localRetiradaResultado?: string },
  ) {
    return this.ciclosService.resultadoDisponivel(req.user, id, body);
  }

  @Patch(':id/finalizar')
  finalizar(@Req() req: RequestComUsuario, @Param('id', ParseIntPipe) id: number) {
    return this.ciclosService.finalizar(req.user, id);
  }

  @Patch(':id/cancelar')
  cancelar(@Req() req: RequestComUsuario, @Param('id', ParseIntPipe) id: number) {
    return this.ciclosService.cancelar(req.user, id);
  }
}
