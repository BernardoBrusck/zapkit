/**
 * @zapkit/crm — CRM do ZapKit: leads, contatos, empresas/organizações,
 * pipeline, valor do negócio, tags e histórico completo da conversa.
 *
 * Estado v0.1: tipos completos + store em memória. A persistência em
 * SQLite é um TODO (ver store.ts). Nenhuma integração externa aqui.
 */

export type PipelineStage =
  | "novo"
  | "em_conversa"
  | "orcamento_enviado"
  | "aguardando_pagamento"
  | "pago"
  | "agendado"
  | "concluido"
  | "perdido";

/** Estágios do pipeline, na ordem. */
export const PIPELINE_STAGES: PipelineStage[] = [
  "novo",
  "em_conversa",
  "orcamento_enviado",
  "aguardando_pagamento",
  "pago",
  "agendado",
  "concluido",
  "perdido",
];

export interface Contact {
  id: string;
  name: string;
  /** Telefone em formato E.164, ex.: +5511999999999. */
  phone: string;
  email?: string;
  companyId?: string;
  tags: string[];
  createdAt: string;
  updatedAt: string;
}

export interface Company {
  id: string;
  name: string;
  /** CNPJ, quando houver. Opcional e nunca obrigatório. */
  cnpj?: string;
  contacts: string[]; // ids de Contact
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Deal {
  id: string;
  leadId: string;
  title: string;
  /** Valor em centavos de real, para evitar erro de ponto flutuante. */
  valueCents: number;
  stage: PipelineStage;
  createdAt: string;
  updatedAt: string;
}

export interface ConversationMessage {
  id: string;
  leadId: string;
  direction: "in" | "out";
  channel: "whatsapp" | "email" | "manual";
  body: string;
  /** Número de referência do atendimento (Decreto 13.135/2026). */
  referenceNumber: string;
  createdAt: string;
}

export interface Lead {
  id: string;
  contactId: string;
  companyId?: string;
  stage: PipelineStage;
  source: "whatsapp" | "indicacao" | "site" | "outro";
  tags: string[];
  /** Resumo vivo do lead, mantido pelo agente e aprovado pelo dono. */
  summary?: string;
  createdAt: string;
  updatedAt: string;
}

export * from "./store.js";
