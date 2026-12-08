import type { Evidence, MemberId, Person } from './network';
export type AssessmentStatus = 'supported' | 'unknown' | 'contradicted';
export interface Criterion { id: string; label: string; terms: string[]; required: boolean }
export interface CriterionAssessment {
  criterionId: string; status: AssessmentStatus; evidenceIds: string[]; caveat: string;
}
export interface RouteRecommendation {
  memberId: MemberId; direct: boolean; strength: 'context' | 'reciprocal' | 'limited';
  explanation: string; evidenceIds: string[]; score: number;
}
export interface CandidateResult {
  person: Pick<Person, 'id' | 'name' | 'headline' | 'location' | 'profileUrl'>;
  classification: 'confirmed' | 'partial' | 'keyword';
  assessments: CriterionAssessment[]; explanation: string; limitations: string[];
  routes: RouteRecommendation[]; evidence: Evidence[]; retrievalScore: number;
}
export interface SearchRequest { query: string; requesterId: MemberId; referenceDate: string }
type Execution =
  | { mode: 'semantic'; provider: string }
  | { mode: 'degraded'; reason: 'missing_credentials' | 'not_enabled' | 'timeout' | 'invalid_output' | 'provider_error'; message: string };
export interface SearchResponse {
  request: SearchRequest; criteria: Criterion[]; interpretation: string;
  execution: Execution; confirmed: CandidateResult[]; partial: CandidateResult[];
  warnings: string[]; metadata: { generatedAt: string; durationMs: number; networkPeople: number; retrieved: number; assessed: number; retrievedIds: string[]; cacheHit?: boolean };
}
