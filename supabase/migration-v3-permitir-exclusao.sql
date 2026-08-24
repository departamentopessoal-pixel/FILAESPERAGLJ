-- Rode este script se você já criou a tabela `pacientes` antes e agora está
-- usando os botões "Excluir" ou "Limpar histórico completo" no painel. Sem
-- essa policy, o Supabase bloqueia qualquer exclusão de linha por causa do
-- RLS, mesmo com a chave anônima.

create policy "Permitir exclusão para todos"
  on public.pacientes for delete
  using (true);
