"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabaseClient";
import {
  Paciente,
  SALA1_LABEL,
  SALA2_LABEL,
  StatusSala,
} from "@/lib/types";

export default function PainelPage() {
  const [pacientes, setPacientes] = useState<Paciente[]>([]);
  const [carregando, setCarregando] = useState(true);

  const carregarFila = useCallback(async () => {
    const { data, error } = await supabase
      .from("pacientes")
      .select("*")
      .eq("concluido_geral", false)
      .order("created_at", { ascending: true });

    if (!error && data) {
      setPacientes(data as Paciente[]);
    }
    setCarregando(false);
  }, []);

  useEffect(() => {
    carregarFila();

    const canal = supabase
      .channel("pacientes-realtime")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "pacientes" },
        () => {
          carregarFila();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(canal);
    };
  }, [carregarFila]);

  async function atualizarStatus(
    id: string,
    campo: "status_sala1" | "status_sala2",
    novoStatus: StatusSala
  ) {
    // Atualização otimista para resposta instantânea na tela do time.
    setPacientes((atual) =>
      atual.map((p) => (p.id === id ? { ...p, [campo]: novoStatus } : p))
    );
    await supabase
      .from("pacientes")
      .update({ [campo]: novoStatus, updated_at: new Date().toISOString() })
      .eq("id", id);
  }

  async function concluirAtendimentoGeral(id: string) {
    setPacientes((atual) => atual.filter((p) => p.id !== id));
    await supabase
      .from("pacientes")
      .update({ concluido_geral: true, updated_at: new Date().toISOString() })
      .eq("id", id);
  }

  const emAtendimentoCount = useMemo(
    () =>
      pacientes.filter(
        (p) => p.status_sala1 === "em_atendimento" || p.status_sala2 === "em_atendimento"
      ).length,
    [pacientes]
  );

  return (
    <main className="min-h-screen px-4 py-8 sm:px-8">
      <div className="mx-auto max-w-3xl">
        <header className="flex flex-wrap items-end justify-between gap-4 mb-7">
          <div>
            <span className="inline-block rounded-full bg-clinic-green-100 px-4 py-1 text-sm font-medium text-clinic-green-700 tracking-wide">
              Medicina do Trabalho
            </span>
            <h1 className="mt-3 font-display text-2xl sm:text-3xl font-semibold text-clinic-text">
              Painel de Atendimento
            </h1>
          </div>
          <Link
            href="/"
            className="text-sm font-medium text-clinic-muted hover:text-clinic-green-600 underline underline-offset-4 decoration-clinic-line"
          >
            + Adicionar pessoa à fila
          </Link>
        </header>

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

        {carregando ? (
          <p className="text-clinic-muted text-sm">Carregando fila...</p>
        ) : pacientes.length === 0 ? (
          <div className="rounded-card border border-dashed border-clinic-line bg-white px-6 py-14 text-center">
            <p className="font-display text-lg text-clinic-text">
              Nenhuma pessoa na fila
            </p>
            <p className="mt-1 text-sm text-clinic-muted">
              Assim que alguém for adicionado pela tela de entrada, aparece
              aqui.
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
}: {
  paciente: Paciente;
  posicao: number;
  onAtualizarStatus: (
    id: string,
    campo: "status_sala1" | "status_sala2",
    novoStatus: StatusSala
  ) => void;
  onConcluir: (id: string) => void;
}) {
  const salasResolvidas = (status: StatusSala) =>
    status === "concluido" || status === "nao_precisa";

  const podeConcluir =
    salasResolvidas(paciente.status_sala1) &&
    salasResolvidas(paciente.status_sala2);

  const emAtendimento =
    paciente.status_sala1 === "em_atendimento" ||
    paciente.status_sala2 === "em_atendimento";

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
            {paciente.matricula ? `Matrícula ${paciente.matricula}` : "Sem matrícula"}
            {" · chegou às "}
            {new Date(paciente.created_at).toLocaleTimeString("pt-BR", {
              hour: "2-digit",
              minute: "2-digit",
            })}
          </p>
        </div>
      </div>

      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <SalaControle
          label={SALA1_LABEL}
          status={paciente.status_sala1}
          onEnviar={() => onAtualizarStatus(paciente.id, "status_sala1", "em_atendimento")}
          onConcluir={() => onAtualizarStatus(paciente.id, "status_sala1", "concluido")}
          onNaoPrecisa={() => onAtualizarStatus(paciente.id, "status_sala1", "nao_precisa")}
          onDesfazer={() => onAtualizarStatus(paciente.id, "status_sala1", "pendente")}
        />
        <SalaControle
          label={SALA2_LABEL}
          status={paciente.status_sala2}
          onEnviar={() => onAtualizarStatus(paciente.id, "status_sala2", "em_atendimento")}
          onConcluir={() => onAtualizarStatus(paciente.id, "status_sala2", "concluido")}
          onNaoPrecisa={() => onAtualizarStatus(paciente.id, "status_sala2", "nao_precisa")}
          onDesfazer={() => onAtualizarStatus(paciente.id, "status_sala2", "pendente")}
        />
      </div>

      <div className="mt-4 flex items-center justify-between gap-3 border-t border-clinic-line pt-4">
        <p className="text-xs text-clinic-muted">
          {podeConcluir
            ? "As duas salas foram definidas."
            : "Aguardando definição das duas salas."}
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

function SalaControle({
  label,
  status,
  onEnviar,
  onConcluir,
  onNaoPrecisa,
  onDesfazer,
}: {
  label: string;
  status: StatusSala;
  onEnviar: () => void;
  onConcluir: () => void;
  onNaoPrecisa: () => void;
  onDesfazer: () => void;
}) {
  return (
    <div className="rounded-xl bg-clinic-bg border border-clinic-line p-3.5">
      <div className="flex items-center justify-between gap-2">
        <p className="text-sm font-medium text-clinic-text leading-snug">
          {label}
        </p>
        <StatusBadge status={status} />
      </div>

      <div className="mt-3 flex flex-wrap gap-2">
        {status === "pendente" && (
          <>
            <button
              onClick={onEnviar}
              className="rounded-lg bg-clinic-green-500 px-3 py-1.5 text-xs font-medium text-white hover:bg-clinic-green-600 transition"
            >
              Enviar para Atendimento
            </button>
            <button
              onClick={onNaoPrecisa}
              className="rounded-lg border border-clinic-line bg-white px-3 py-1.5 text-xs font-medium text-clinic-muted hover:border-clinic-muted transition"
            >
              Não precisa desse exame
            </button>
          </>
        )}

        {status === "em_atendimento" && (
          <>
            <button
              onClick={onConcluir}
              className="rounded-lg bg-clinic-green-500 px-3 py-1.5 text-xs font-medium text-white hover:bg-clinic-green-600 transition"
            >
              Concluir sala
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

function StatusBadge({ status }: { status: StatusSala }) {
  const estilos: Record<StatusSala, string> = {
    pendente: "bg-white border border-clinic-line text-clinic-muted",
    em_atendimento: "bg-clinic-amber-100 text-clinic-amber-600",
    concluido: "bg-clinic-green-100 text-clinic-green-700",
    nao_precisa: "bg-clinic-bg border border-clinic-line text-clinic-muted",
  };

  const textos: Record<StatusSala, string> = {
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
