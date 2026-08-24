-- Execute este script no SQL Editor do Supabase (Project > SQL Editor > New query)

create extension if not exists "pgcrypto";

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

-- Habilita o Realtime para a tabela (necessário para o painel atualizar sozinho
-- em todas as telas conectadas). Se der erro dizendo que a publicação já
-- inclui a tabela, pode ignorar.
alter publication supabase_realtime add table public.pacientes;

-- RLS: como é uma ferramenta interna usada apenas pela equipe (sem login de
-- usuário final), liberamos leitura/escrita para a chave anônima. Se preferir
-- exigir login, troque estas policies por regras baseadas em auth.uid().
alter table public.pacientes enable row level security;

create policy "Permitir leitura para todos"
  on public.pacientes for select
  using (true);

create policy "Permitir inserção para todos"
  on public.pacientes for insert
  with check (true);

create policy "Permitir atualização para todos"
  on public.pacientes for update
  using (true);

create policy "Permitir exclusão para todos"
  on public.pacientes for delete
  using (true);
