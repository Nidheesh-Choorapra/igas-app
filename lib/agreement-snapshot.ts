import type { Category } from "@/lib/format";

export type AgreementDay = {
  eventDate: string;
  readyBy: string;
  location: string;
  serviceLines: { label: string; count: number }[];
};

export type AgreementSnapshot = {
  studioName: string;
  studioAddress: string;
  clientName: string;
  clientAddress: string;
  eventDate: string;
  readyBy: string;
  location: string;
  category: Category;
  persons: number;
  serviceLines: { label: string; count: number }[];
  days?: AgreementDay[];
  totalAmount: number;
  advanceReceived: number;
  advancePaidOn: string;
  balanceDue: number;
  clauses: string[];
};
