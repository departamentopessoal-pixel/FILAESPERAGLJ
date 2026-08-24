-- Rode este script SOMENTE SE você já criou a tabela `pacientes` com o
-- schema.sql anterior (colunas status_sala1 / status_sala2). Ele separa os
-- exames em 4 colunas independentes, mantendo os dados que já existem na
-- fila. Depois de rodar, pode apagar os pacientes de teste se quiser.

alter table public.pacientes
  add column if not exists status_anamnese text not null default 'pendente'
    check (status_anamnese in ('pendente', 'em_atendimento', 'concluido')),
  add column if not exists status_avaliacao_clinica text not null default 'pendente'
    check (status_avaliacao_clinica in ('pendente', 'em_atendimento', 'concluido')),
  add column if not exists status_coleta_sangue text not null default 'pendente'
    check (status_coleta_sangue in ('pendente', 'em_atendimento', 'concluido', 'nao_precisa')),
  add column if not exists status_audiometria text not null default 'pendente'
    check (status_audiometria in ('pendente', 'em_atendimento', 'concluido', 'nao_precisa'));

-- Se quiser tentar aproveitar o status das colunas antigas antes de remover
-- (opcional — pule se preferir começar do zero):
-- update public.pacientes set status_anamnese = status_sala1 where status_sala1 in ('pendente','em_atendimento','concluido');
-- update public.pacientes set status_coleta_sangue = status_sala1 where status_sala1 = 'nao_precisa';
-- update public.pacientes set status_avaliacao_clinica = status_sala2 where status_sala2 in ('pendente','em_atendimento','concluido');
-- update public.pacientes set status_audiometria = status_sala2 where status_sala2 = 'nao_precisa';

alter table public.pacientes
  drop column if exists status_sala1,
  drop column if exists status_sala2;
