# Saude Inteligente

Sistema web para acompanhamento de pacientes em UBS, com fila de atendimento,
solicitacao de exames, ciclos de acompanhamento, notificacoes simuladas por
WhatsApp, logs de auditoria e dashboard por perfil.

## Objetivo

O projeto organiza o fluxo de atendimento de um paciente dentro da UBS:

1. O paciente chega na UBS e informa nome/CPF.
2. O atendente busca o paciente; se nao existir, faz o cadastro.
3. O paciente entra na fila do dia.
4. A fila muda entre `aguardando`, `em_atendimento`, `atendido` ou `cancelado`.
5. Se um exame for solicitado, ele aparece na pagina de Exames como `solicitado`.
6. Quando o exame e agendado, o sistema abre um ciclo automaticamente.
7. O ciclo acompanha `exame_agendado`, `exame_concluido`, `resultado_disponivel` e `finalizado`.
8. Quando o paciente busca o resultado, o ciclo e finalizado.

Latitude, longitude e redistribuicao/realocacao de pacientes foram removidas do escopo para manter o projeto mais simples.

## Tecnologias

- Backend: NestJS
- Banco de dados: MySQL
- ORM: TypeORM
- Autenticacao: JWT
- Frontend: Angular
- Ambiente local: Docker Compose

## Estrutura

```txt
backend/
  src/
    auth/
    usuarios/
    ubs/
    pacientes/
    fila/
    exames/
    ciclos/
    notificacoes/
    logs/
    dashboard/

frontend/
  src/

docker-compose.yml
```

## Regras de acesso

### ADMIN

O ADMIN tem acesso geral ao sistema:

- Visualiza todas as UBSs.
- Visualiza todos os pacientes.
- Visualiza fila, exames e ciclos de todas as UBSs.
- Cadastra, edita, ativa e desativa atendentes.
- Cadastra e edita UBSs.
- Visualiza logs.
- Acessa o dashboard geral.

### ATENDENTE

O atendente tem acesso limitado a UBS em que trabalha:

- Visualiza apenas pacientes da sua UBS.
- Visualiza apenas fila, exames e ciclos da sua UBS.
- Pode cadastrar pacientes da sua UBS.
- Pode operar fila, exames e ciclos da sua UBS.
- Nao acessa funcoes administrativas como atendentes, logs e cadastro de UBSs.

Usuarios com `ativo: false` nao conseguem fazer login nem continuar usando token antigo.

## Modulos do Backend

### Auth

Responsavel por login JWT e identificacao do usuario logado.

Rotas:

```txt
POST /auth/login
GET  /auth/me
```

### Usuarios e Atendentes

Responsavel por cadastro e manutencao dos atendentes. Apenas ADMIN acessa.

Rotas:

```txt
GET   /usuarios/atendentes
GET   /usuarios/atendentes?busca=maria
GET   /usuarios/atendentes?ubsId=1
GET   /usuarios/atendentes?incluirInativos=true
POST  /usuarios/atendentes
PATCH /usuarios/atendentes/:id
PATCH /usuarios/:id/status
```

### UBSs

Responsavel pelo cadastro das UBSs. Apenas ADMIN acessa.

Rotas:

```txt
GET   /ubs
GET   /ubs?busca=central
GET   /ubs?incluirInativas=true
GET   /ubs/:id
POST  /ubs
PATCH /ubs/:id
PATCH /ubs/:id/status
```

### Pacientes

Responsavel por cadastro, busca, edicao e desativacao de pacientes.

Rotas:

```txt
GET   /pacientes
GET   /pacientes?busca=joao
GET   /pacientes?ubsId=1
GET   /pacientes?incluirInativos=true
GET   /pacientes/:id
POST  /pacientes
PATCH /pacientes/:id
PATCH /pacientes/:id/desativar
PATCH /pacientes/:id/reativar
```

### Fila da UBS

Responsavel pelo fluxo diario de atendimento.

Status:

```txt
aguardando
em_atendimento
atendido
cancelado
```

Rotas:

```txt
GET   /fila
GET   /fila?ubsId=1
GET   /fila?status=aguardando
POST  /fila
PATCH /fila/:id/chamar
PATCH /fila/:id/finalizar
PATCH /fila/:id/cancelar
```

### Exames

Responsavel pela etapa inicial do exame. O exame nasce como `solicitado`. Quando ele e agendado, o sistema abre um ciclo automaticamente.

Status:

```txt
solicitado
agendado
concluido
resultado_disponivel
cancelado
```

Rotas:

```txt
GET   /exames
GET   /exames?busca=joao
GET   /exames?status=solicitado
GET   /exames?tipoExame=sangue
GET   /exames/:id
POST  /exames
PATCH /exames/:id
PATCH /exames/:id/agendar
PATCH /exames/:id/cancelar
```

### Ciclos

Responsavel por acompanhar o paciente apos o exame ser agendado.

Status:

```txt
exame_agendado
exame_concluido
resultado_disponivel
finalizado
cancelado
```

Rotas:

```txt
GET   /ciclos
GET   /ciclos?busca=joao
GET   /ciclos?status=resultado_disponivel
GET   /ciclos?incluirEncerrados=true
GET   /ciclos/:id
PATCH /ciclos/:id/exame-concluido
PATCH /ciclos/:id/resultado-disponivel
PATCH /ciclos/:id/finalizar
PATCH /ciclos/:id/cancelar
```

### Notificacoes

Simula integracao com WhatsApp. As notificacoes ficam registradas no banco.

Eventos principais:

- Exame agendado.
- Lembrete 3 dias antes.
- Lembrete 1 dia antes.
- Exame concluido.
- Resultado disponivel.

Rotas:

```txt
GET /notificacoes
GET /notificacoes?busca=joao
GET /notificacoes?statusEnvio=enviado
GET /notificacoes?exameId=1
GET /notificacoes?pacienteId=1
```

### Logs

Registra acoes importantes para auditoria do ADMIN.

Acoes principais:

```txt
CADASTROU_EXAME
ALTEROU_STATUS_EXAME
ALTEROU_STATUS_CICLO
ABRIU_CICLO
FINALIZOU_CICLO
ENVIOU_NOTIFICACAO_AUTO
CANCELOU_EXAME
```

Rotas:

```txt
GET /logs
GET /logs?busca=joao
GET /logs?acao=ALTEROU_STATUS_CICLO
GET /logs?usuarioId=1
GET /logs?pacienteId=1
GET /logs?cicloId=1
```

### Dashboard

Retorna indicadores para a tela inicial.

Rota:

```txt
GET /dashboard
```

Indicadores:

- Pessoas na fila.
- Pessoas em atendimento.
- Ciclos incompletos.
- Pacientes aguardando exame.
- Resultados disponiveis.
- Pacientes parados.
- Total de pacientes.
- Tempo medio de fechamento do ciclo.
- Lotacao por UBS.

## Fluxo principal de exame e ciclo

```txt
POST /exames
status: solicitado
ciclo: ainda nao existe

PATCH /exames/:id/agendar
status do exame: agendado
ciclo criado automaticamente com status: exame_agendado
gera notificacoes simuladas e log

PATCH /ciclos/:id/exame-concluido
status do ciclo: exame_concluido
status do exame: concluido
gera notificacao simulada e log

PATCH /ciclos/:id/resultado-disponivel
status do ciclo: resultado_disponivel
status do exame: resultado_disponivel
gera notificacao simulada e log

PATCH /ciclos/:id/finalizar
status do ciclo: finalizado
gera log de fechamento
```

## Como Rodar Localmente

### 1. Instalar dependencias

Na raiz do projeto:

```bash
npm install
```

### 2. Subir o MySQL

```bash
docker compose up -d
```

### 3. Criar o arquivo `.env` do backend

Crie `backend/.env`:

```env
PORT=3000

DB_HOST=localhost
DB_PORT=3306
DB_USERNAME=saude_user
DB_PASSWORD=saude_password
DB_DATABASE=saude_inteligente
DB_SYNCHRONIZE=true

JWT_SECRET=segredo_super_simples_para_dev
JWT_EXPIRES_IN=1d
```

### 4. Rodar seed

```bash
cd backend
npm run seed
```

Usuarios iniciais:

```txt
ADMIN: admin@ubs.com / admin123
ATENDENTE: atendente@ubs.com / atendente123
```

### 5. Rodar backend

Dentro de `backend`:

```bash
npm run start:dev
```

Backend:

```txt
http://localhost:3000
```

### 6. Rodar frontend

Em outro terminal, na raiz:

```bash
npm run start:frontend
```

Frontend:

```txt
http://localhost:4200
```

## Teste Rapido de Login

```http
POST http://localhost:3000/auth/login
Content-Type: application/json
```

Body:

```json
{
  "email": "admin@ubs.com",
  "senha": "admin123"
}
```

Use o token retornado nas demais chamadas:

```http
Authorization: Bearer SEU_TOKEN
```

## Observacoes de Desenvolvimento

- O backend usa `DB_SYNCHRONIZE=true` para facilitar o desenvolvimento.
- Em ambiente de producao, o ideal e trocar `synchronize` por migrations.
- Nao existe `DELETE` fisico para usuarios e pacientes; o projeto usa ativacao/desativacao para preservar historico.
- A integracao com WhatsApp e simulada por registros na tabela de notificacoes.
- O backend e responsavel por aplicar a regra de escopo por UBS. O frontend nao deve depender apenas de filtros visuais para seguranca.
