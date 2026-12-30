import { neon, NeonQueryFunction } from "@neondatabase/serverless";

// Este arquivo só pode ser usado no servidor (rotas em app/api). A
// DATABASE_URL dá acesso total ao banco e nunca deve ir para o navegador.

type Sql = NeonQueryFunction<false, false>;

let conexao: Sql | null = null;
let tabelaPronta: Promise<void> | null = null;

async function criarTabela(sql: Sql) {
  const [{ existe }] = await sql`
    select to_regclass('public.pacientes') is not null as existe`;
  if (existe) return;

  await sql`
    create table if not exists public.pacientes (
      id uuid primary key default gen_random_uuid(),
      nome text not null,
      matricula text,
      status_anamnese text not null default 'pendente'
        check (status_anamnese in ('pendente', 'em_atendimento', 'concluido')),
      status_avaliacao_clinica text not null default 'pendente'
        check (status_avaliacao_clinica in ('pendente', 'em_atendimento', 'concluido')),
      status_coleta_sangue text not null default 'pendente'
        check (status_coleta_sangue in ('pendente', 'em_atendimento', 'concluido', 'nao_precisa')),
      status_audiometria text not null default 'pendente'
        check (status_audiometria in ('pendente', 'em_atendimento', 'concluido', 'nao_precisa')),
      concluido_geral boolean not null default false,
      created_at timestamptz not null default now(),
      updated_at timestamptz not null default now()
    )`;
  await sql`
    create index if not exists pacientes_fila_idx
      on public.pacientes (created_at)
      where concluido_geral = false`;
}

// Devolve a conexão já com a tabela criada (cria sozinha no primeiro acesso).
export async function obterBanco(): Promise<Sql> {
  if (!conexao) {
    const url = process.env.DATABASE_URL;
    if (!url) {
      throw new Error("Neon não configurado: defina DATABASE_URL.");
    }
    conexao = neon(url, { fetchOptions: { cache: "no-store" } });
  }
  const sql = conexao;

  if (!tabelaPronta) {
    tabelaPronta = criarTabela(sql).catch((erro) => {
      // Permite tentar de novo na próxima requisição.
      tabelaPronta = null;
      throw erro;
    });
  }
  await tabelaPronta;
  return sql;
}
