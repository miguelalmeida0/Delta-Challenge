export const MEMBERS = [
  { id: 'lerato', name: 'Lerato Mokoena', folder: 'lerato_mokoena_linkedin_export', slug: 'lerato-mokoena' },
  { id: 'jonas', name: 'Jonas Weber', folder: 'jonas_weber_linkedin_export', slug: 'jonas-weber' },
  { id: 'priya', name: 'Priya Nair', folder: 'priya_nair_linkedin_export', slug: 'priya-nair' },
  { id: 'tom', name: 'Tom Okafor', folder: 'tom_okafor_linkedin_export', slug: 'tom-okafor' },
] as const;
export type MemberId = typeof MEMBERS[number]['id'];
export const REFERENCE_DATE = '2026-12-08';
export type SourceKind = 'connection' | 'contact' | 'profile' | 'message';
export interface Evidence {
  id: string; personId: string; source: string; record: number; field: string;
  value: unknown; text: string; kind: SourceKind; date?: string; futureDated?: boolean;
}
export interface Person {
  id: string; name: string; aliases: string[]; profileUrl: string | null;
  headline: string; location: string; evidenceIds: string[]; warnings: string[];
}
export interface Interaction { evidenceId: string; date: string; direction: 'in' | 'out'; text: string }
export interface Relationship {
  personId: string; memberId: MemberId; evidenceIds: string[];
  contextIds: string[]; interactions: Interaction[];
}
export interface ImportDiagnostics {
  counts: Record<SourceKind, number>; people: number; networkPeople: number;
  relationships: number; duplicateMessages: number; unresolvedIdentities: number;
  ambiguousEmails: number; futureProfiles: number; skippedMessages: number; warnings: string[];
}
export interface Network {
  version: 1; referenceDate: string; importedAt: string;
  people: Person[]; relationships: Relationship[]; evidence: Record<string, Evidence>;
  diagnostics: ImportDiagnostics;
}
