// Anamnese e Avaliação Clínica são obrigatórios para todos: não têm "não precisa".
export type StatusObrigatorio = "pendente" | "em_atendimento" | "concluido";

// Coleta de Sangue e Audiometria não são obrigatórios para todos.
export type StatusOpcional =
  | "pendente"
  | "em_atendimento"
  | "concluido"
  | "nao_precisa";

export type StatusExame = StatusObrigatorio | StatusOpcional;

export interface Paciente {
  id: string;
  nome: string;
  matricula: string | null;
  status_anamnese: StatusObrigatorio;
  status_coleta_sangue: StatusOpcional;
  status_audiometria: StatusOpcional;
  status_avaliacao_clinica: StatusObrigatorio;
  concluido_geral: boolean;
  created_at: string;
  updated_at: string;
}

export const SALA1_LABEL = "Sala 1 — Anamnese + Coleta de Sangue";
export const SALA2_LABEL = "Sala 2 — Audiometria + Avaliação Clínica";

export const ANAMNESE_LABEL = "Anamnese";
export const COLETA_SANGUE_LABEL = "Coleta de Sangue";
export const AUDIOMETRIA_LABEL = "Audiometria";
export const AVALIACAO_CLINICA_LABEL = "Avaliação Clínica";
