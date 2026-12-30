"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ANAMNESE_LABEL,
  AUDIOMETRIA_LABEL,
  AVALIACAO_CLINICA_LABEL,
  COLETA_SANGUE_LABEL,
  Paciente,
  SALA1_LABEL,
  SALA2_LABEL,
  StatusExame,
} from "@/lib/types";

const SENHA_KEY = "atendimento_senha";

// De quanto em quanto tempo o painel busca novidades no banco.
const INTERVALO_ATUALIZACAO_MS = 3000;

function chamarApi(senha: string, method = "GET", corpo?: object) {
  return fetch("/api/pacientes", {
    method,
    cache: "no-store",
    headers: {
      "Content-Type": "application/json",
      "x-senha": encodeURIComponent(senha),
    },
    body: corpo ? JSON.stringify(corpo) : undefined,
  });
}

export default function AtendimentoPage() {
  // null = ainda não verificado; "" = precisa digitar a senha.
  const [senha, setSenha] = useState<string | null>(null);

  useEffect(() => {
    setSenha(sessionStorage.getItem(SENHA_KEY) ?? "");
  }, []);

  const sair = useCallback(() => {
    sessionStorage.removeItem(SENHA_KEY);
    setSenha("");
  }, []);

  if (senha === null) {
    return null;
  }

  if (!senha) {
    return <TelaSenha onEntrar={setSenha} />;
  }

  return <Painel senha={senha} onSenhaInvalida={sair} />;
}

function TelaSenha({ onEntrar }: { onEntrar: (senha: string) => void }) {
  const [senha, setSenha] = useState("");
  const [erro, setErro] = useState<string | null>(null);
  const [verificando, setVerificando] = useState(false);

  async function verificar(e: React.FormEvent) {
    e.preventDefault();
    setVerificando(true);
    try {
      const resposta = await chamarApi(senha);
      if (resposta.ok) {
        sessionStorage.setItem(SENHA_KEY, senha);
        onEntrar(senha);
      } else if (resposta.status === 401) {
        setErro("Senha incorreta.");
      } else {
        setErro("Não foi possível acessar o banco. Tente novamente.");
      }
    } catch {
      setErro("Sem conexão. Tente novamente.");
    } finally {
      setVerificando(false);
    }
  }

  return (
    <main className="min-h-screen flex flex-col items-center justify-center px-6 py-12">
      <div className="w-full max-w-xs">
        <div className="mb-6 text-center">
          <span className="inline-block rounded-full bg-clinic-green-100 px-4 py-1 text-sm font-medium text-clinic-green-700 tracking-wide">
            Medicina do Trabalho
          </span>
          <h1 className="mt-4 font-display text-2xl font-semibold text-clinic-text">
            Painel da Equipe
          </h1>
        </div>
        <form
          onSubmit={verificar}
          className="rounded-card bg-white shadow-card border border-clinic-line p-6 flex flex-col gap-4"
        >
          <div>
            <label
              htmlFor="senha"
              className="block text-sm font-medium text-clinic-text mb-1.5"
            >
              Senha de acesso
            </label>
            <input
              id="senha"
              type="password"
              inputMode="numeric"
              value={senha}
              onChange={(e) => {
                setSenha(e.target.value);
                setErro(null);
              }}
              autoFocus
              className="w-full rounded-xl border border-clinic-line bg-white px-4 py-3 text-clinic-text outline-none focus:border-clinic-green-400 focus:ring-2 focus:ring-clinic-green-100 transition"
            />
            {erro && <p className="mt-1.5 text-sm text-red-600">{erro}</p>}
          </div>
          <button
            type="submit"
            disabled={verificando}
            className="w-full rounded-xl bg-clinic-green-500 py-3 text-white font-medium hover:bg-clinic-green-600 disabled:opacity-60 transition"
          >
            {verificando ? "Entrando..." : "Entrar"}
          </button>
        </form>
      </div>
    </main>
  );
}

function Painel({
  senha,
  onSenhaInvalida,
}: {
  senha: string;
  onSenhaInvalida: () => void;
}) {
  const [aba, setAba] = useState<"fila" | "concluidos">("fila");
  const [pacientes, setPacientes] = useState<Paciente[]>([]);
  const [concluidos, setConcluidos] = useState<Paciente[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [falhaConexao, setFalhaConexao] = useState(false);

  // Evitam que uma busca iniciada antes de um clique desfaça na tela o que
  // acabou de ser alterado.
  const versao = useRef(0);
  const gravando = useRef(0);

  const carregar = useCallback(async () => {
    if (gravando.current > 0) return;
    const versaoInicial = versao.current;
    try {
      const resposta = await chamarApi(senha);
      if (resposta.status === 401) {
        onSenhaInvalida();
        return;
      }
      if (!resposta.ok) throw new Error();
      const dados = await resposta.json();
      if (versao.current !== versaoInicial) return;
      setPacientes(dados.fila as Paciente[]);
      setConcluidos(dados.concluidos as Paciente[]);
      setFalhaConexao(false);
      setCarregando(false);
    } catch {
      setFalhaConexao(true);
    }
  }, [senha, onSenhaInvalida]);

  // Grava no banco e depois recarrega, para a tela sempre refletir o que
  // ficou salvo de verdade (inclusive se a gravação falhar).
  async function gravar(method: "PATCH" | "DELETE", corpo: object) {
    versao.current++;
    gravando.current++;
    try {
      const resposta = await chamarApi(senha, method, corpo);
      if (!resposta.ok) throw new Error();
    } catch {
      window.alert(
        "Não foi possível salvar a última alteração. Confira a conexão e tente novamente."
      );
    } finally {
      gravando.current--;
      versao.current++;
    }
    carregar();
  }

  useEffect(() => {
    let ativo = true;
    let timer: ReturnType<typeof setTimeout>;

    // Só busca com a aba visível, para não gastar o plano gratuito à toa.
    async function ciclo() {
      if (!document.hidden) await carregar();
      if (ativo) timer = setTimeout(ciclo, INTERVALO_ATUALIZACAO_MS);
    }
    function aoVoltar() {
      if (!document.hidden) carregar();
    }

    ciclo();
    document.addEventListener("visibilitychange", aoVoltar);
    return () => {
      ativo = false;
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", aoVoltar);
    };
  }, [carregar]);

  async function atualizarStatus(
    id: string,
    campo:
      | "status_anamnese"
      | "status_coleta_sangue"
      | "status_audiometria"
      | "status_avaliacao_clinica",
    novoStatus: StatusExame
  ) {
    setPacientes((atual) =>
      atual.map((p) => (p.id === id ? { ...p, [campo]: novoStatus } : p))
    );
    await gravar("PATCH", { id, campo, valor: novoStatus });
  }

  async function concluirAtendimentoGeral(id: string) {
    const paciente = pacientes.find((p) => p.id === id);
    setPacientes((atual) => atual.filter((p) => p.id !== id));
    if (paciente) {
      setConcluidos((atual) => [
        { ...paciente, concluido_geral: true },
        ...atual,
      ]);
    }
    await gravar("PATCH", { id, campo: "concluido_geral", valor: true });
  }

  async function reabrirAtendimento(id: string) {
    const paciente = concluidos.find((p) => p.id === id);
    setConcluidos((atual) => atual.filter((p) => p.id !== id));
    if (paciente) {
      setPacientes((atual) =>
        [...atual, { ...paciente, concluido_geral: false }].sort(
          (a, b) => a.created_at.localeCompare(b.created_at)
        )
      );
    }
    await gravar("PATCH", { id, campo: "concluido_geral", valor: false });
  }

  async function excluirPaciente(id: string, nome: string) {
    const confirmar = window.confirm(
      `Excluir ${nome} da fila? Essa ação não pode ser desfeita.`
    );
    if (!confirmar) return;

    setPacientes((atual) => atual.filter((p) => p.id !== id));
    setConcluidos((atual) => atual.filter((p) => p.id !== id));
    await gravar("DELETE", { id });
  }

  async function limparHistoricoCompleto() {
    const confirmar = window.confirm(
      "Isso vai apagar TODOS os registros do banco, inclusive os atendimentos já concluídos. Essa ação não pode ser desfeita. Confirma a limpeza completa?"
    );
    if (!confirmar) return;

    const confirmarDeNovo = window.confirm(
      "Tem certeza mesmo? Todo o histórico será perdido permanentemente."
    );
    if (!confirmarDeNovo) return;

    setPacientes([]);
    setConcluidos([]);
    await gravar("DELETE", { tudo: true });
  }

  const emAtendimentoCount = useMemo(
    () =>
      pacientes.filter(
        (p) =>
          p.status_anamnese === "em_atendimento" ||
          p.status_coleta_sangue === "em_atendimento" ||
          p.status_audiometria === "em_atendimento" ||
          p.status_avaliacao_clinica === "em_atendimento"
      ).length,
    [pacientes]
  );

  return (
    <main className="min-h-screen px-4 py-8 sm:px-8">
      <div className="mx-auto max-w-3xl">
        <header className="mb-7 flex flex-wrap items-start justify-between gap-3">
          <div>
            <span className="inline-block rounded-full bg-clinic-green-100 px-4 py-1 text-sm font-medium text-clinic-green-700 tracking-wide">
              Medicina do Trabalho
            </span>
            <h1 className="mt-3 font-display text-2xl sm:text-3xl font-semibold text-clinic-text">
              Painel de Atendimento
            </h1>
          </div>
          <button
            onClick={limparHistoricoCompleto}
            className="mt-1 text-xs font-medium text-red-600/80 hover:text-red-700 underline underline-offset-4 decoration-red-200"
          >
            Limpar histórico completo
          </button>
        </header>

        {falhaConexao && (
          <p className="mb-5 rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-sm text-red-700">
            Sem conexão com o banco. Tentando novamente...
          </p>
        )}

        <div className="flex gap-3 mb-6">
          <div className="rounded-xl border border-clinic-line bg-white px-4 py-2.5">
            <span className="text-lg font-semibold text-clinic-text">
              {pacientes.length}
            </span>{" "}
            <span className="text-sm text-clinic-muted">na fila</span>
          </div>
          <div className="rounded-xl border border-clinic-amber-300/60 bg-clinic-amber-100 px-4 py-2.5">
            <span className="text-lg font-semibold text-clinic-amber-600">
              {emAtendimentoCount}
            </span>{" "}
            <span className="text-sm text-clinic-amber-600/80">
              em atendimento
            </span>
          </div>
        </div>

        <div className="flex gap-1 mb-6 rounded-xl bg-clinic-bg border border-clinic-line p-1 w-fit">
          <button
            onClick={() => setAba("fila")}
            className={`rounded-lg px-4 py-2 text-sm font-medium transition ${
              aba === "fila"
                ? "bg-white text-clinic-text shadow-sm border border-clinic-line"
                : "text-clinic-muted hover:text-clinic-text"
            }`}
          >
            Na fila
          </button>
          <button
            onClick={() => setAba("concluidos")}
            className={`rounded-lg px-4 py-2 text-sm font-medium transition ${
              aba === "concluidos"
                ? "bg-white text-clinic-text shadow-sm border border-clinic-line"
                : "text-clinic-muted hover:text-clinic-text"
            }`}
          >
            Concluídos{" "}
            <span className="text-clinic-muted">({concluidos.length})</span>
          </button>
        </div>

        {aba === "fila" ? (
          carregando ? (
            <p className="text-clinic-muted text-sm">Carregando fila...</p>
          ) : pacientes.length === 0 ? (
            <div className="rounded-card border border-dashed border-clinic-line bg-white px-6 py-14 text-center">
              <p className="font-display text-lg text-clinic-text">
                Nenhuma pessoa na fila
              </p>
              <p className="mt-1 text-sm text-clinic-muted">
                Assim que alguém for adicionado pela tela de lançamento,
                aparece aqui.
              </p>
            </div>
          ) : (
            <ul className="flex flex-col gap-4">
              {pacientes.map((paciente, index) => (
                <PacienteCard
                  key={paciente.id}
                  paciente={paciente}
                  posicao={index + 1}
                  onAtualizarStatus={atualizarStatus}
                  onConcluir={concluirAtendimentoGeral}
                  onExcluir={excluirPaciente}
                />
              ))}
            </ul>
          )
        ) : carregando ? (
          <p className="text-clinic-muted text-sm">Carregando concluídos...</p>
        ) : concluidos.length === 0 ? (
          <div className="rounded-card border border-dashed border-clinic-line bg-white px-6 py-14 text-center">
            <p className="font-display text-lg text-clinic-text">
              Nenhum atendimento concluído ainda
            </p>
            <p className="mt-1 text-sm text-clinic-muted">
              Assim que alguém for finalizado, aparece aqui pra conferência.
            </p>
          </div>
        ) : (
          <ul className="flex flex-col gap-3">
            {concluidos.map((paciente) => (
              <ConcluidoCard
                key={paciente.id}
                paciente={paciente}
                onReabrir={reabrirAtendimento}
                onExcluir={excluirPaciente}
              />
            ))}
          </ul>
        )}
      </div>
    </main>
  );
}

function PacienteCard({
  paciente,
  posicao,
  onAtualizarStatus,
  onConcluir,
  onExcluir,
}: {
  paciente: Paciente;
  posicao: number;
  onAtualizarStatus: (
    id: string,
    campo:
      | "status_anamnese"
      | "status_coleta_sangue"
      | "status_audiometria"
      | "status_avaliacao_clinica",
    novoStatus: StatusExame
  ) => void;
  onConcluir: (id: string) => void;
  onExcluir: (id: string, nome: string) => void;
}) {
  const resolvido = (status: StatusExame) =>
    status === "concluido" || status === "nao_precisa";

  const podeConcluir =
    paciente.status_anamnese === "concluido" &&
    paciente.status_avaliacao_clinica === "concluido" &&
    resolvido(paciente.status_coleta_sangue) &&
    resolvido(paciente.status_audiometria);

  const emAtendimento = [
    paciente.status_anamnese,
    paciente.status_coleta_sangue,
    paciente.status_audiometria,
    paciente.status_avaliacao_clinica,
  ].includes("em_atendimento");

  const corBorda = podeConcluir
    ? "border-l-clinic-green-400"
    : emAtendimento
    ? "border-l-clinic-amber-500"
    : "border-l-clinic-line";

  return (
    <li
      className={`rounded-card bg-white border border-clinic-line border-l-4 ${corBorda} shadow-card p-5`}
    >
      <div className="flex items-start gap-4">
        <div className="flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-full bg-clinic-green-50 border border-clinic-green-200">
          <span className="font-display text-lg font-semibold text-clinic-green-600">
            {posicao}
          </span>
        </div>
        <div className="min-w-0 flex-1">
          <p className="font-medium text-clinic-text truncate">
            {paciente.nome}
          </p>
          <p className="text-sm text-clinic-muted">
            {paciente.matricula
              ? `Matrícula ${paciente.matricula}`
              : "Sem matrícula"}
            {" · chegou às "}
            {new Date(paciente.created_at).toLocaleTimeString("pt-BR", {
              hour: "2-digit",
              minute: "2-digit",
            })}
          </p>
        </div>
        <button
          onClick={() => onExcluir(paciente.id, paciente.nome)}
          className="flex-shrink-0 text-xs font-medium text-clinic-muted hover:text-red-600 transition"
          title="Excluir da fila"
        >
          Excluir
        </button>
      </div>

      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <div className="rounded-xl bg-clinic-bg border border-clinic-line p-3.5">
          <p className="text-xs font-medium text-clinic-muted mb-3">
            {SALA1_LABEL}
          </p>
          <div className="flex flex-col gap-3">
            <ExameControle
              label={ANAMNESE_LABEL}
              obrigatorio
              status={paciente.status_anamnese}
              onEnviar={() =>
                onAtualizarStatus(paciente.id, "status_anamnese", "em_atendimento")
              }
              onConcluir={() =>
                onAtualizarStatus(paciente.id, "status_anamnese", "concluido")
              }
              onNaoPrecisa={() => {}}
              onDesfazer={() =>
                onAtualizarStatus(paciente.id, "status_anamnese", "pendente")
              }
            />
            <ExameControle
              label={COLETA_SANGUE_LABEL}
              status={paciente.status_coleta_sangue}
              onEnviar={() =>
                onAtualizarStatus(paciente.id, "status_coleta_sangue", "em_atendimento")
              }
              onConcluir={() =>
                onAtualizarStatus(paciente.id, "status_coleta_sangue", "concluido")
              }
              onNaoPrecisa={() =>
                onAtualizarStatus(paciente.id, "status_coleta_sangue", "nao_precisa")
              }
              onDesfazer={() =>
                onAtualizarStatus(paciente.id, "status_coleta_sangue", "pendente")
              }
            />
          </div>
        </div>

        <div className="rounded-xl bg-clinic-bg border border-clinic-line p-3.5">
          <p className="text-xs font-medium text-clinic-muted mb-3">
            {SALA2_LABEL}
          </p>
          <div className="flex flex-col gap-3">
            <ExameControle
              label={AUDIOMETRIA_LABEL}
              status={paciente.status_audiometria}
              onEnviar={() =>
                onAtualizarStatus(paciente.id, "status_audiometria", "em_atendimento")
              }
              onConcluir={() =>
                onAtualizarStatus(paciente.id, "status_audiometria", "concluido")
              }
              onNaoPrecisa={() =>
                onAtualizarStatus(paciente.id, "status_audiometria", "nao_precisa")
              }
              onDesfazer={() =>
                onAtualizarStatus(paciente.id, "status_audiometria", "pendente")
              }
            />
            <ExameControle
              label={AVALIACAO_CLINICA_LABEL}
              obrigatorio
              status={paciente.status_avaliacao_clinica}
              onEnviar={() =>
                onAtualizarStatus(
                  paciente.id,
                  "status_avaliacao_clinica",
                  "em_atendimento"
                )
              }
              onConcluir={() =>
                onAtualizarStatus(
                  paciente.id,
                  "status_avaliacao_clinica",
                  "concluido"
                )
              }
              onNaoPrecisa={() => {}}
              onDesfazer={() =>
                onAtualizarStatus(
                  paciente.id,
                  "status_avaliacao_clinica",
                  "pendente"
                )
              }
            />
          </div>
        </div>
      </div>

      <div className="mt-4 flex items-center justify-between gap-3 border-t border-clinic-line pt-4">
        <p className="text-xs text-clinic-muted">
          {podeConcluir
            ? "Todos os exames aplicáveis foram definidos."
            : "Aguardando definição dos exames."}
        </p>
        <button
          onClick={() => onConcluir(paciente.id)}
          disabled={!podeConcluir}
          className="rounded-lg bg-clinic-green-500 px-4 py-2 text-sm font-medium text-white hover:bg-clinic-green-600 disabled:cursor-not-allowed disabled:bg-clinic-line disabled:text-clinic-muted transition"
        >
          Atendimento Concluído
        </button>
      </div>
    </li>
  );
}

function ConcluidoCard({
  paciente,
  onReabrir,
  onExcluir,
}: {
  paciente: Paciente;
  onReabrir: (id: string) => void;
  onExcluir: (id: string, nome: string) => void;
}) {
  return (
    <li className="rounded-card bg-white border border-clinic-line p-4 flex items-center gap-4">
      <div className="min-w-0 flex-1">
        <p className="font-medium text-clinic-text truncate">
          {paciente.nome}
        </p>
        <p className="text-sm text-clinic-muted">
          {paciente.matricula
            ? `Matrícula ${paciente.matricula}`
            : "Sem matrícula"}
          {" · concluído às "}
          {new Date(paciente.updated_at).toLocaleTimeString("pt-BR", {
            hour: "2-digit",
            minute: "2-digit",
          })}
        </p>
        <div className="mt-2 flex flex-wrap gap-1.5">
          <MiniBadge label={ANAMNESE_LABEL} status={paciente.status_anamnese} />
          <MiniBadge
            label={COLETA_SANGUE_LABEL}
            status={paciente.status_coleta_sangue}
          />
          <MiniBadge
            label={AUDIOMETRIA_LABEL}
            status={paciente.status_audiometria}
          />
          <MiniBadge
            label={AVALIACAO_CLINICA_LABEL}
            status={paciente.status_avaliacao_clinica}
          />
        </div>
      </div>
      <div className="flex flex-shrink-0 flex-col items-end gap-2">
        <button
          onClick={() => onReabrir(paciente.id)}
          className="text-xs font-medium text-clinic-green-600 hover:text-clinic-green-700 underline underline-offset-4 decoration-clinic-green-200"
        >
          Reabrir
        </button>
        <button
          onClick={() => onExcluir(paciente.id, paciente.nome)}
          className="text-xs font-medium text-clinic-muted hover:text-red-600 transition"
        >
          Excluir
        </button>
      </div>
    </li>
  );
}

function MiniBadge({ label, status }: { label: string; status: StatusExame }) {
  const cores: Record<StatusExame, string> = {
    pendente: "bg-white border border-clinic-line text-clinic-muted",
    em_atendimento: "bg-clinic-amber-100 text-clinic-amber-600",
    concluido: "bg-clinic-green-100 text-clinic-green-700",
    nao_precisa: "bg-clinic-bg border border-clinic-line text-clinic-muted",
  };

  return (
    <span
      className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${cores[status]}`}
    >
      {label}
    </span>
  );
}

function ExameControle({
  label,
  status,
  obrigatorio = false,
  onEnviar,
  onConcluir,
  onNaoPrecisa,
  onDesfazer,
}: {
  label: string;
  status: StatusExame;
  obrigatorio?: boolean;
  onEnviar: () => void;
  onConcluir: () => void;
  onNaoPrecisa: () => void;
  onDesfazer: () => void;
}) {
  return (
    <div>
      <div className="flex items-center justify-between gap-2">
        <p className="text-sm font-medium text-clinic-text leading-snug">
          {label}
          {obrigatorio && (
            <span className="ml-1.5 text-[10px] font-normal text-clinic-green-600 align-middle">
              obrigatório
            </span>
          )}
        </p>
        <StatusBadge status={status} />
      </div>

      <div className="mt-2 flex flex-wrap gap-2">
        {status === "pendente" && (
          <>
            <button
              onClick={onEnviar}
              className="rounded-lg bg-clinic-green-500 px-3 py-1.5 text-xs font-medium text-white hover:bg-clinic-green-600 transition"
            >
              Enviar para Atendimento
            </button>
            {!obrigatorio && (
              <button
                onClick={onNaoPrecisa}
                className="rounded-lg border border-clinic-line bg-white px-3 py-1.5 text-xs font-medium text-clinic-muted hover:border-clinic-muted transition"
              >
                Não precisa desse exame
              </button>
            )}
          </>
        )}

        {status === "em_atendimento" && (
          <>
            <button
              onClick={onConcluir}
              className="rounded-lg bg-clinic-green-500 px-3 py-1.5 text-xs font-medium text-white hover:bg-clinic-green-600 transition"
            >
              Concluir
            </button>
            <button
              onClick={onDesfazer}
              className="rounded-lg border border-clinic-line bg-white px-3 py-1.5 text-xs font-medium text-clinic-muted hover:border-clinic-muted transition"
            >
              Desfazer
            </button>
          </>
        )}

        {(status === "concluido" || status === "nao_precisa") && (
          <button
            onClick={onDesfazer}
            className="text-xs font-medium text-clinic-muted hover:text-clinic-green-600 underline underline-offset-4 decoration-clinic-line"
          >
            Desfazer
          </button>
        )}
      </div>
    </div>
  );
}

function StatusBadge({ status }: { status: StatusExame }) {
  const estilos: Record<StatusExame, string> = {
    pendente: "bg-white border border-clinic-line text-clinic-muted",
    em_atendimento: "bg-clinic-amber-100 text-clinic-amber-600",
    concluido: "bg-clinic-green-100 text-clinic-green-700",
    nao_precisa: "bg-clinic-bg border border-clinic-line text-clinic-muted",
  };

  const textos: Record<StatusExame, string> = {
    pendente: "Aguardando",
    em_atendimento: "Em atendimento",
    concluido: "Concluído",
    nao_precisa: "Não precisa",
  };

  return (
    <span
      className={`flex-shrink-0 rounded-full px-2.5 py-1 text-xs font-medium ${estilos[status]}`}
    >
      {textos[status]}
    </span>
  );
}
