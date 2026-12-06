/**
 * @zapkit/notifications — Notificações: WhatsApp, e-mail e digest.
 *
 * Uma notificação nunca é dono de nada: ela avisa quem é o dono.
 * Canais são plugáveis; o roteamento (quem recebe, por onde, quando)
 * fica na configuração do negócio, não no código.
 */

export type NotificationChannel = "whatsapp" | "email" | "in_app";
export type NotificationKind =
  | "task_assigned"
  | "task_overdue"
  | "task_escalated"
  | "payment_received"
  | "payment_overdue"
  | "appointment_reminder"
  | "human_handoff"
  | "daily_digest";

export interface Notification {
  kind: NotificationKind;
  channel: NotificationChannel;
  /** Para quem: telefone (WhatsApp), e-mail ou id do usuário (in-app). */
  to: string;
  title: string;
  body: string;
  /** Id da tarefa/atendimento relacionado, quando houver. */
  relatedId?: string;
  createdAt: string;
}

export interface NotificationSender {
  send(notification: Omit<Notification, "createdAt">): Promise<boolean>;
}

/**
 * Roteador simples: escolhe o canal por tipo de notificação.
 * TODO: tornar configurável por negócio (ex.: cobrança só por WhatsApp).
 */
export function routeNotification(
  kind: NotificationKind,
  to: { whatsapp?: string; email?: string; userId?: string },
): NotificationChannel[] {
  const channels: NotificationChannel[] = [];
  if (kind === "daily_digest") {
    if (to.whatsapp) channels.push("whatsapp");
    if (to.email) channels.push("email");
    return channels;
  }
  if (to.whatsapp) channels.push("whatsapp");
  if (to.email && (kind === "task_overdue" || kind === "human_handoff")) channels.push("email");
  if (to.userId) channels.push("in_app");
  return channels;
}

/** Sender que só registra (para testes). TODO: plugar WhatsApp/e-mail reais. */
export class LogNotificationSender implements NotificationSender {
  public sent: Notification[] = [];

  async send(input: Omit<Notification, "createdAt">): Promise<boolean> {
    this.sent.push({ ...input, createdAt: new Date().toISOString() });
    return true;
  }
}
