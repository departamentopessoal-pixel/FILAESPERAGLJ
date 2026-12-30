-- O sistema cria esta tabela sozinho no primeiro acesso (veja lib/db.ts).
-- Este script só é necessário se você preferir criar manualmente no
-- SQL Editor do Neon.

create table if not exists public.pacientes (
  id uuid primary key default gen_random_uuid(),
  nome text not null,
  matricula text,

  -- Anamnese e Avaliação Clínica são obrigatórios para todos: sem "nao_precisa".
  status_anamnese text not null default 'pendente'
    check (status_anamnese in ('pendente', 'em_atendimento', 'concluido')),
  status_avaliacao_clinica text not null default 'pendente'
    check (status_avaliacao_clinica in ('pendente', 'em_atendimento', 'concluido')),

  -- Coleta de Sangue e Audiometria não são obrigatórios para todos.
  status_coleta_sangue text not null default 'pendente'
    check (status_coleta_sangue in ('pendente', 'em_atendimento', 'concluido', 'nao_precisa')),
  status_audiometria text not null default 'pendente'
    check (status_audiometria in ('pendente', 'em_atendimento', 'concluido', 'nao_precisa')),

  concluido_geral boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists pacientes_fila_idx
  on public.pacientes (created_at)
  where concluido_geral = false;
