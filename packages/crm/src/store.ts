import type { Company, Contact, ConversationMessage, Deal, Lead } from "./types.js";

/**
 * Store de CRM em memória (v0.1).
 *
 * TODO: substituir por persistência em SQLite (ver docs/ARCHITECTURE.md).
 * A interface abaixo é o contrato: a troca de implementação não deve
 * mudar quem chama. Dados em memória se perdem ao reiniciar — não usar
 * em produção nesta versão.
 */
export interface CrmStore {
  createLead(lead: Omit<Lead, "id" | "createdAt" | "updatedAt">): Lead;
  getLead(id: string): Lead | undefined;
  listLeads(stage?: Lead["stage"]): Lead[];
  updateLead(id: string, patch: Partial<Lead>): Lead | undefined;
  createContact(contact: Omit<Contact, "id" | "createdAt" | "updatedAt">): Contact;
  getContact(id: string): Contact | undefined;
  createCompany(company: Omit<Company, "id" | "createdAt" | "updatedAt">): Company;
  createDeal(deal: Omit<Deal, "id" | "createdAt" | "updatedAt">): Deal;
  addMessage(message: Omit<ConversationMessage, "id" | "createdAt">): ConversationMessage;
  getHistory(leadId: string): ConversationMessage[];
}

function now(): string {
  return new Date().toISOString();
}

function id(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

export class InMemoryCrmStore implements CrmStore {
  private leads = new Map<string, Lead>();
  private contacts = new Map<string, Contact>();
  private companies = new Map<string, Company>();
  private deals = new Map<string, Deal>();
  private messages: ConversationMessage[] = [];

  createLead(input: Omit<Lead, "id" | "createdAt" | "updatedAt">): Lead {
    const lead: Lead = { ...input, id: id("lead"), createdAt: now(), updatedAt: now() };
    this.leads.set(lead.id, lead);
    return lead;
  }

  getLead(leadId: string): Lead | undefined {
    return this.leads.get(leadId);
  }

  listLeads(stage?: Lead["stage"]): Lead[] {
    const all = [...this.leads.values()];
    return stage ? all.filter((l) => l.stage === stage) : all;
  }

  updateLead(leadId: string, patch: Partial<Lead>): Lead | undefined {
    const lead = this.leads.get(leadId);
    if (!lead) return undefined;
    const updated: Lead = { ...lead, ...patch, id: lead.id, updatedAt: now() };
    this.leads.set(leadId, updated);
    return updated;
  }

  createContact(input: Omit<Contact, "id" | "createdAt" | "updatedAt">): Contact {
    const contact: Contact = { ...input, id: id("contact"), createdAt: now(), updatedAt: now() };
    this.contacts.set(contact.id, contact);
    return contact;
  }

  getContact(contactId: string): Contact | undefined {
    return this.contacts.get(contactId);
  }

  createCompany(input: Omit<Company, "id" | "createdAt" | "updatedAt">): Company {
    const company: Company = { ...input, id: id("company"), createdAt: now(), updatedAt: now() };
    this.companies.set(company.id, company);
    return company;
  }

  createDeal(input: Omit<Deal, "id" | "createdAt" | "updatedAt">): Deal {
    const deal: Deal = { ...input, id: id("deal"), createdAt: now(), updatedAt: now() };
    this.deals.set(deal.id, deal);
    return deal;
  }

  addMessage(input: Omit<ConversationMessage, "id" | "createdAt">): ConversationMessage {
    const message: ConversationMessage = { ...input, id: id("msg"), createdAt: now() };
    this.messages.push(message);
    return message;
  }

  getHistory(leadId: string): ConversationMessage[] {
    return this.messages.filter((m) => m.leadId === leadId);
  }
}

export { type Company, type Contact, type ConversationMessage, type Deal, type Lead } from "./types.js";
