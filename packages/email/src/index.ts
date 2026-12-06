/**
 * @zapkit/email — E-mail com a conta do usuário (Gmail / SMTP).
 *
 * O ZapKit nunca envia e-mail pela conta dele — ele não tem conta.
 * O dono conecta o Gmail (OAuth) ou um SMTP próprio, e os templates
 * são em português. O envio real é um TODO: aqui ficam a interface
 * e os templates.
 */

export type EmailProvider = "gmail" | "smtp";

export interface EmailMessage {
  to: string;
  subject: string;
  bodyText: string;
  bodyHtml?: string;
}

export interface EmailSender {
  send(message: EmailMessage): Promise<{ messageId: string }>;
}

export type TemplateId =
  | "follow_up_orcamento"
  | "cobranca_pix"
  | "confirmacao_pagamento"
  | "confirmacao_agendamento"
  | "lembrete_agendamento"
  | "pedido_avaliacao";

export interface TemplateVars {
  nome?: string;
  empresa?: string;
  valor?: string;
  vencimento?: string;
  dataHora?: string;
  linkPagamento?: string;
  [key: string]: string | undefined;
}

export function renderTemplate(id: TemplateId, vars: TemplateVars): EmailMessage {
  const nome = vars.nome ?? "Olá";
  switch (id) {
    case "follow_up_orcamento":
      return {
        to: "",
        subject: `Seu orçamento — ${vars.empresa ?? "ZapKit"}`,
        bodyText: `${nome}, tudo bem?\n\nPassando para saber se você teve a chance de olhar o orçamento que enviamos. Qualquer dúvida, é só responder este e-mail ou chamar no WhatsApp.\n\nObrigado!`,
      };
    case "cobranca_pix":
      return {
        to: "",
        subject: `Cobrança Pix — ${vars.valor ?? ""}`,
        bodyText: `${nome}, segue a cobrança Pix no valor de ${vars.valor ?? ""}, com vencimento em ${vars.vencimento ?? ""}.\n\nLink de pagamento: ${vars.linkPagamento ?? ""}\n\nAssim que o pagamento for confirmado, avisamos por aqui.`,
      };
    case "confirmacao_pagamento":
      return {
        to: "",
        subject: "Pagamento confirmado ✅",
        bodyText: `${nome}, seu pagamento de ${vars.valor ?? ""} foi confirmado. Muito obrigado!\n\nQualquer coisa, estamos por aqui.`,
      };
    case "confirmacao_agendamento":
      return {
        to: "",
        subject: `Agendamento confirmado — ${vars.dataHora ?? ""}`,
        bodyText: `${nome}, seu agendamento está confirmado para ${vars.dataHora ?? ""}.\n\nSe precisar remarcar, responda este e-mail.`,
      };
    case "lembrete_agendamento":
      return {
        to: "",
        subject: `Lembrete: agendamento em ${vars.dataHora ?? ""}`,
        bodyText: `${nome}, lembrando do seu agendamento em ${vars.dataHora ?? ""}.\n\nAté lá!`,
      };
    case "pedido_avaliacao":
      return {
        to: "",
        subject: "Como foi o atendimento?",
        bodyText: `${nome}, ficamos felizes em ter atendido você! Se puder, deixe uma avaliação — ajuda muito um negócio pequeno como o nosso.\n\nObrigado!`,
      };
  }
}

/**
 * TODO: implementar GmailSender (OAuth do usuário, googleapis) e
 * SmtpSender (nodemailer). Ambos devem usar apenas as credenciais
 * do usuário, nunca uma conta compartilhada.
 */
export class NotImplementedEmailSender implements EmailSender {
  async send(_message: EmailMessage): Promise<{ messageId: string }> {
    throw new Error(
      "EmailSender não implementado: conecte Gmail (OAuth) ou SMTP nas configurações. Ver docs/SETUP.md.",
    );
  }
}
