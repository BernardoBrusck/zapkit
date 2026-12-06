/**
 * @zapkit/agent — Configuração do agente de atendimento.
 *
 * O agente é configurado por texto, pelo dono do negócio: regras, tom,
 * o que pode fazer sozinho e o que exige aprovação humana.
 * Ações irreversíveis (enviar cobrança, cancelar, apagar, prometer
 * desconto) nunca acontecem sem aprovação — ver `requiresApproval`.
 */
export interface AgentConfig {
  /** Nome do negócio, ex.: "Salão da Ana". */
  businessName: string;
  /** Tom: "amigável e direto", "formal", etc. */
  tone: string;
  /** Regras em linguagem natural, ex.: "Nunca prometa desconto sem aprovar." */
  rules: string[];
  /** O que o agente pode fazer sozinho. */
  canDo: string[];
  /** O que o agente nunca faz. */
  neverDo: string[];
  /** Ações que exigem aprovação humana antes de executar. */
  requiresApproval: string[];
}

export const DEFAULT_AGENT_CONFIG: AgentConfig = {
  businessName: "Meu Negócio",
  tone: "amigável, direto e em português brasileiro",
  rules: [
    "Responda sempre em português brasileiro.",
    "Se não souber a resposta, diga que vai confirmar com o responsável — nunca invente preço, prazo ou disponibilidade.",
    "Ofereça falar com um humano sempre que o cliente pedir, ou quando o assunto for reclamação, cancelamento ou pagamento.",
    "Nunca peça senha, código ou dados de cartão.",
  ],
  canDo: [
    "Responder dúvidas sobre produtos, preços e horários.",
    "Enviar orçamentos já aprovados pelo dono.",
    "Agendar horários disponíveis.",
    "Registrar o atendimento no CRM.",
  ],
  neverDo: [
    "Prometer desconto ou prazo sem aprovação.",
    "Cancelar um pedido ou agendamento sem aprovação.",
    "Enviar cobrança sem aprovação.",
    "Compartilhar dados de outros clientes.",
  ],
  requiresApproval: ["enviar_cobranca_pix", "cancelar", "prometer_desconto", "apagar_dados"],
};

export function buildSystemPrompt(config: AgentConfig): string {
  return [
    `Você é o agente de atendimento de ${config.businessName}.`,
    `Tom: ${config.tone}.`,
    "",
    "Regras:",
    ...config.rules.map((r) => `- ${r}`),
    "",
    "Você pode:",
    ...config.canDo.map((c) => `- ${c}`),
    "",
    "Você nunca deve:",
    ...config.neverDo.map((n) => `- ${n}`),
    "",
    "Estas ações exigem aprovação humana antes de executar:",
    ...config.requiresApproval.map((a) => `- ${a}`),
  ].join("\n");
}
