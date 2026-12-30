"use client";

import { useEffect, useState } from "react";

interface Toast {
  posicao: number;
  nome: string;
}

export default function LancamentoPage() {
  const [nome, setNome] = useState("");
  const [matricula, setMatricula] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [totalNaFila, setTotalNaFila] = useState<number | null>(null);
  const [toast, setToast] = useState<Toast | null>(null);

  useEffect(() => {
    carregarTotal();
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 4000);
    return () => clearTimeout(timer);
  }, [toast]);

  async function carregarTotal() {
    try {
      const resposta = await fetch("/api/pacientes?total=1", {
        cache: "no-store",
      });
      if (!resposta.ok) return;
      const { total } = await resposta.json();
      setTotalNaFila(total);
    } catch {
      // Sem conexão: mantém o último total exibido.
    }
  }

  async function adicionarNaFila(e: React.FormEvent) {
    e.preventDefault();
    setErro(null);

    const nomeLimpo = nome.trim();
    if (!nomeLimpo) {
      setErro("Informe o nome da pessoa.");
      return;
    }

    setEnviando(true);
    try {
      const resposta = await fetch("/api/pacientes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ nome: nomeLimpo, matricula }),
      });
      if (!resposta.ok) throw new Error();
      const { posicao } = await resposta.json();
      setToast({ posicao, nome: nomeLimpo });
    } catch {
      setErro("Não foi possível adicionar à fila. Tente novamente.");
      return;
    } finally {
      setEnviando(false);
    }

    setNome("");
    setMatricula("");
    carregarTotal();
  }

  return (
    <main className="min-h-screen flex flex-col items-center justify-center px-6 py-12">
      {toast && (
        <div className="fixed top-6 left-1/2 -translate-x-1/2 z-50 w-[calc(100%-3rem)] max-w-sm animate-toast-in">
          <div className="flex items-center gap-3 rounded-xl bg-clinic-green-600 px-4 py-3.5 shadow-card text-white">
            <span className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-full bg-white/15 font-display text-base font-semibold">
              {toast.posicao}
            </span>
            <div className="min-w-0">
              <p className="text-sm font-medium truncate">{toast.nome}</p>
              <p className="text-xs text-white/80">
                Adicionado à fila — posição {toast.posicao}
              </p>
            </div>
          </div>
        </div>
      )}

      <div className="w-full max-w-md">
        <div className="mb-8 text-center">
          <span className="inline-block rounded-full bg-clinic-green-100 px-4 py-1 text-sm font-medium text-clinic-green-700 tracking-wide">
            Medicina do Trabalho
          </span>
          <h1 className="mt-4 font-display text-3xl font-semibold text-clinic-text">
            Fila de Atendimento
          </h1>
          <p className="mt-2 text-clinic-muted">
            Informe seus dados para entrar na fila de atendimento.
          </p>
        </div>

        <div className="rounded-card bg-clinic-surface shadow-card border border-clinic-line p-7">
          <form onSubmit={adicionarNaFila} className="flex flex-col gap-5">
            <div>
              <label
                htmlFor="nome"
                className="block text-sm font-medium text-clinic-text mb-1.5"
              >
                Nome completo
              </label>
              <input
                id="nome"
                type="text"
                value={nome}
                onChange={(e) => setNome(e.target.value)}
                placeholder="Ex: Maria da Silva Santos"
                autoComplete="off"
                autoFocus
                className="w-full rounded-xl border border-clinic-line bg-white px-4 py-3 text-clinic-text placeholder:text-clinic-muted/70 outline-none focus:border-clinic-green-400 focus:ring-2 focus:ring-clinic-green-100 transition"
              />
            </div>

            <div>
              <label
                htmlFor="matricula"
                className="block text-sm font-medium text-clinic-text mb-1.5"
              >
                Matrícula{" "}
                <span className="text-clinic-muted font-normal">
                  (opcional)
                </span>
              </label>
              <input
                id="matricula"
                type="text"
                value={matricula}
                onChange={(e) => setMatricula(e.target.value)}
                placeholder="Ex: 00123"
                autoComplete="off"
                className="w-full rounded-xl border border-clinic-line bg-white px-4 py-3 text-clinic-text placeholder:text-clinic-muted/70 outline-none focus:border-clinic-green-400 focus:ring-2 focus:ring-clinic-green-100 transition"
              />
            </div>

            {erro && <p className="text-sm text-red-600 -mt-1">{erro}</p>}

            <button
              type="submit"
              disabled={enviando}
              className="mt-1 w-full rounded-xl bg-clinic-green-500 py-3.5 text-white font-medium hover:bg-clinic-green-600 active:bg-clinic-green-700 disabled:opacity-60 transition"
            >
              {enviando ? "Adicionando..." : "Adicionar à Fila"}
            </button>
          </form>
        </div>

        {totalNaFila !== null && (
          <p className="mt-5 text-center text-sm text-clinic-muted">
            {totalNaFila} pessoa{totalNaFila === 1 ? "" : "s"} aguardando no
            momento
          </p>
        )}
      </div>
    </main>
  );
}
