import {
  Body,
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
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
import { FilaService } from './fila.service';
import { StatusFila } from './fila.entity';

type RequestComUsuario = Request & {
  user: RequestUser;
};

@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(PerfilUsuario.ADMIN, PerfilUsuario.ATENDENTE)
@Controller('fila')
export class FilaController {
  constructor(private readonly filaService: FilaService) {}

  @Get()
  listar(
    @Req() req: RequestComUsuario,
    @Query('ubsId') ubsId?: string,
    @Query('status') status?: StatusFila,
  ) {
    return this.filaService.listar(req.user, ubsId ? Number(ubsId) : undefined, status);
  }

  @Post()
  criar(
    @Req() req: RequestComUsuario,
    @Body() body: { pacienteId: number; ubsId: number },
  ) {
    return this.filaService.criar({
      pacienteId: body.pacienteId,
      ubsId: body.ubsId,
      usuario: req.user,
    });
  }

  @Patch(':id/chamar')
  chamar(@Req() req: RequestComUsuario, @Param('id', ParseIntPipe) id: number) {
    return this.filaService.chamar(req.user, id);
  }

  @Patch(':id/finalizar')
  finalizar(@Req() req: RequestComUsuario, @Param('id', ParseIntPipe) id: number) {
    return this.filaService.finalizar(req.user, id);
  }

  @Patch(':id/cancelar')
  cancelar(@Req() req: RequestComUsuario, @Param('id', ParseIntPipe) id: number) {
    return this.filaService.cancelar(req.user, id);
  }
}
