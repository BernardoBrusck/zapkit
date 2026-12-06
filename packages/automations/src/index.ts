/**
 * @zapkit/automations — Fluxos de automação como dados, não como integração viva.
 *
 * Cada automação é uma lista de passos com gatilhos e atrasos. O motor que
 * executa os passos (agenda, envia mensagem, cobra Pix) é um TODO em
 * apps/server; aqui fica a definição — legível, testável e versionável.
 */

export type AutomationStepKind =
  | "send_whatsapp"
  | "send_email"
  | "create_task"
  | "charge_pix"
  | "confirm_payment"
  | "request_review"
  | "book_appointment"
  | "wait";

export interface AutomationStep {
  kind: AutomationStepKind;
  /** Atraso em horas após o passo anterior (0 = imediato). */
  delayHours: number;
  /** Template ou texto (chave do template em packages/email ou do WhatsApp). */
  template?: string;
  /** Condição para executar o passo, ex.: "payment_status == 'pending'". */
  condition?: string;
  description: string;
}

export interface Automation {
  id: string;
  name: string;
  description: string;
  trigger: string;
  steps: AutomationStep[];
}

/** Orçamento → follow-up em 24h → cobrança Pix → confirmação → avaliação. */
export const QUOTE_TO_PAYMENT: Automation = {
  id: "quote-to-payment",
  name: "Orçamento até pagamento",
  description:
    "Depois do orçamento enviado: cobra follow-up em 24h, envia a cobrança Pix, confirma o pagamento e pede avaliação.",
  trigger: "deal.stage == 'orcamento_enviado'",
  steps: [
    {
      kind: "wait",
      delayHours: 24,
      condition: "deal.stage == 'orcamento_enviado'",
      description: "Esperar 24h sem resposta ao orçamento.",
    },
    {
      kind: "send_whatsapp",
      delayHours: 0,
      template: "follow_up_orcamento",
      description: "Follow-up do orçamento no WhatsApp.",
    },
    {
      kind: "charge_pix",
      delayHours: 0,
      condition: "lead.aceitou_orcamento == true",
      description: "Enviar cobrança Pix com valor e vencimento.",
    },
    {
      kind: "wait",
      delayHours: 48,
      condition: "payment_status == 'pending'",
      description: "Esperar até 48h pelo pagamento.",
    },
    {
      kind: "send_whatsapp",
      delayHours: 0,
      condition: "payment_status == 'pending'",
      template: "lembrete_pix",
      description: "Lembrete de cobrança Pix (cobrança, não spam: no máximo 1 por dia).",
    },
    {
      kind: "confirm_payment",
      delayHours: 0,
      condition: "payment_status == 'paid'",
      description: "Confirmar pagamento e agradecer.",
    },
    {
      kind: "request_review",
      delayHours: 24,
      condition: "payment_status == 'paid'",
      template: "pedido_avaliacao",
      description: "Pedir avaliação 24h depois do pagamento confirmado.",
    },
  ],
};

/** Agendamento: confirma, lembra na véspera e no dia. */
export const APPOINTMENT_FLOW: Automation = {
  id: "appointment",
  name: "Agendamento",
  description: "Confirma o agendamento, lembra na véspera e 1h antes.",
  trigger: "appointment.created",
  steps: [
    {
      kind: "book_appointment",
      delayHours: 0,
      description: "Criar evento no Google Agenda (TODO: OAuth do usuário).",
    },
    {
      kind: "send_whatsapp",
      delayHours: 0,
      template: "confirmacao_agendamento",
      description: "Confirmar data e hora no WhatsApp.",
    },
    {
      kind: "send_whatsapp",
      delayHours: 24,
      template: "lembrete_agendamento",
      description: "Lembrete na véspera. TODO: o motor deve calcular a partir da data do evento, não do passo.",
    },
  ],
};

export const AUTOMATIONS: Automation[] = [QUOTE_TO_PAYMENT, APPOINTMENT_FLOW];
