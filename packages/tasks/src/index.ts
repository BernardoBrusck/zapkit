/**
 * @zapkit/tasks — Tarefas e lembretes com dono nomeado.
 *
 * Regra central do ZapKit: uma notificação não é dono. Toda tarefa tem
 * um responsável, um prazo, um estado de aceitação e um dono reserva
 * que assume se ninguém responder em N horas. Sem isso, o trabalho
 * some no meio da conversa — a falha de accountability mais comum
 * em fluxos com agente de IA.
 */

export type TaskStatus = "aberta" | "aceita" | "devolvida" | "concluida" | "vencida";
export type TaskKind =
  | "follow_up"
  | "cobranca"
  | "agendamento"
  | "resposta_cliente"
  | "aprovacao"
  | "outra";

export interface Task {
  id: string;
  kind: TaskKind;
  title: string;
  description?: string;
  /** Dono nomeado — pessoa (ou o próprio dono do negócio), nunca "o sistema". */
  owner: string;
  /** Dono reserva: assume se o dono não aceitar/responder em `escalateAfterHours`. */
  backupOwner?: string;
  /** Horas sem resposta antes de escalar para o dono reserva. */
  escalateAfterHours: number;
  dueAt: string; // ISO 8601
  status: TaskStatus;
  leadId?: string;
  /** Motivo da devolução, quando a tarefa volta com lacunas. */
  returnReason?: string;
  createdAt: string;
  updatedAt: string;
}

export interface TaskStore {
  create(task: Omit<Task, "id" | "status" | "createdAt" | "updatedAt">): Task;
  get(id: string): Task | undefined;
  listOpen(): Task[];
  listOverdue(now?: Date): Task[];
  accept(id: string, owner: string): Task | undefined;
  /** Devolve a tarefa com o motivo — o agente precisa completar o que falta. */
  returnTask(id: string, reason: string): Task | undefined;
  complete(id: string): Task | undefined;
  escalate(id: string): Task | undefined;
}

function nowIso(): string {
  return new Date().toISOString();
}

function newId(): string {
  return `task_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

export class InMemoryTaskStore implements TaskStore {
  private tasks = new Map<string, Task>();

  create(input: Omit<Task, "id" | "status" | "createdAt" | "updatedAt">): Task {
    const task: Task = {
      ...input,
      id: newId(),
      status: "aberta",
      createdAt: nowIso(),
      updatedAt: nowIso(),
    };
    this.tasks.set(task.id, task);
    return task;
  }

  get(taskId: string): Task | undefined {
    return this.tasks.get(taskId);
  }

  listOpen(): Task[] {
    return [...this.tasks.values()].filter((t) => t.status === "aberta" || t.status === "aceita");
  }

  listOverdue(now = new Date()): Task[] {
    return [...this.tasks.values()].filter(
      (t) => (t.status === "aberta" || t.status === "aceita") && new Date(t.dueAt) < now,
    );
  }

  accept(taskId: string, owner: string): Task | undefined {
    return this.update(taskId, { status: "aceita", owner });
  }

  returnTask(taskId: string, reason: string): Task | undefined {
    return this.update(taskId, { status: "devolvida", returnReason: reason });
  }

  complete(taskId: string): Task | undefined {
    return this.update(taskId, { status: "concluida" });
  }

  escalate(taskId: string): Task | undefined {
    const task = this.tasks.get(taskId);
    if (!task || !task.backupOwner) return undefined;
    // TODO: notificar o dono reserva (WhatsApp) ao escalar — ver packages/notifications.
    return this.update(taskId, { owner: task.backupOwner, status: "aberta" });
  }

  private update(taskId: string, patch: Partial<Task>): Task | undefined {
    const task = this.tasks.get(taskId);
    if (!task) return undefined;
    const updated: Task = { ...task, ...patch, id: task.id, updatedAt: nowIso() };
    this.tasks.set(taskId, updated);
    return updated;
  }
}

/** Resumo do digest diário: o que ainda está aberto, vencido ou esperando decisão. */
export function buildDailyDigest(tasks: Task[]): string {
  const open = tasks.filter((t) => t.status === "aberta" || t.status === "aceita");
  const overdue = tasks.filter((t) => t.status === "vencida");
  const lines = ["📋 ZapKit — resumo do dia", ""];
  lines.push(`Abertas: ${open.length} · Vencidas: ${overdue.length}`);
  for (const t of open) {
    lines.push(`- [${t.status}] ${t.title} — dono: ${t.owner}, prazo: ${t.dueAt}`);
  }
  if (open.length === 0) lines.push("Nada aberto. 🎉");
  return lines.join("\n");
}
