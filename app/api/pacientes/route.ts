import { NextRequest, NextResponse } from "next/server";
import { obterBanco } from "@/lib/db";

export const dynamic = "force-dynamic";

const OBRIGATORIO = ["pendente", "em_atendimento", "concluido"];
const OPCIONAL = [...OBRIGATORIO, "nao_precisa"];

// Únicos campos (e valores) que o painel pode alterar.
const CAMPOS: Record<string, unknown[]> = {
  status_anamnese: OBRIGATORIO,
  status_avaliacao_clinica: OBRIGATORIO,
  status_coleta_sangue: OPCIONAL,
  status_audiometria: OPCIONAL,
  concluido_geral: [true, false],
};

function senhaValida(req: NextRequest) {
  const correta = process.env.NEXT_PUBLIC_ATENDIMENTO_SENHA || "123456";
  return req.headers.get("x-senha") === encodeURIComponent(correta);
}

function falha(mensagem: string, status: number) {
  return NextResponse.json({ erro: mensagem }, { status });
}

function falhaBanco(erro: unknown) {
  console.error("Erro no banco:", erro);
  return falha("Erro ao acessar o banco.", 500);
}

// GET ?total=1 → quantidade na fila (tela de lançamento, sem senha)
// GET          → fila e concluídos (painel, com senha)
export async function GET(req: NextRequest) {
  const soTotal = req.nextUrl.searchParams.has("total");
  if (!soTotal && !senhaValida(req)) return falha("Senha incorreta.", 401);

  try {
    const sql = await obterBanco();
    if (soTotal) {
      const [{ total }] = await sql`
        select count(*)::int as total from pacientes
        where concluido_geral = false`;
      return NextResponse.json({ total });
    }

    const [fila, concluidos] = await Promise.all([
      sql`select * from pacientes where concluido_geral = false
          order by created_at asc`,
      sql`select * from pacientes where concluido_geral = true
          order by updated_at desc limit 200`,
    ]);
    return NextResponse.json({ fila, concluidos });
  } catch (erro) {
    return falhaBanco(erro);
  }
}

// Entrada na fila (tela de lançamento, sem senha). Devolve a posição.
export async function POST(req: NextRequest) {
  const corpo = await req.json().catch(() => null);
  const nome = typeof corpo?.nome === "string" ? corpo.nome.trim() : "";
  const matricula =
    typeof corpo?.matricula === "string" ? corpo.matricula.trim() : "";
  if (!nome || nome.length > 200 || matricula.length > 50) {
    return falha("Dados inválidos.", 400);
  }

  try {
    const sql = await obterBanco();
    await sql`
      insert into pacientes (nome, matricula)
      values (${nome}, ${matricula || null})`;
    const [{ total }] = await sql`
      select count(*)::int as total from pacientes
      where concluido_geral = false`;
    return NextResponse.json({ posicao: total });
  } catch (erro) {
    return falhaBanco(erro);
  }
}

// Altera um exame ou conclui/reabre o atendimento (painel, com senha).
export async function PATCH(req: NextRequest) {
  if (!senhaValida(req)) return falha("Senha incorreta.", 401);

  const corpo = await req.json().catch(() => null);
  const { id, campo, valor } = corpo ?? {};
  if (
    typeof id !== "string" ||
    typeof campo !== "string" ||
    !Object.hasOwn(CAMPOS, campo) ||
    !CAMPOS[campo].includes(valor)
  ) {
    return falha("Dados inválidos.", 400);
  }

  try {
    const sql = await obterBanco();
    // `campo` só pode ser um dos nomes fixos de CAMPOS, conferido acima.
    await sql.query(
      `update pacientes set ${campo} = $1, updated_at = now() where id = $2`,
      [valor, id]
    );
    return NextResponse.json({ ok: true });
  } catch (erro) {
    return falhaBanco(erro);
  }
}

// { id } exclui uma pessoa; { tudo: true } limpa o banco (painel, com senha).
export async function DELETE(req: NextRequest) {
  if (!senhaValida(req)) return falha("Senha incorreta.", 401);

  const corpo = await req.json().catch(() => null);
  try {
    if (corpo?.tudo === true) {
      const sql = await obterBanco();
      await sql`delete from pacientes`;
    } else if (typeof corpo?.id === "string") {
      const sql = await obterBanco();
      await sql`delete from pacientes where id = ${corpo.id}`;
    } else {
      return falha("Dados inválidos.", 400);
    }
    return NextResponse.json({ ok: true });
  } catch (erro) {
    return falhaBanco(erro);
  }
}
