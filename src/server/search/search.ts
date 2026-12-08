import { DemoLimitError } from '../demo/limits';
import type { Network } from '../../domain/network';
import type { CandidateResult, CriterionAssessment, SearchRequest, SearchResponse } from '../../domain/search';
import { interpret } from './interpret';
import { buildIndex, retrieve } from './retrieve';
import { rankCandidates } from './rank';
import { routesFor } from '../relationships/routes';
import { ModelError, type JsonModel } from '../ai/provider';
import { assessWithModel, interpretWithModel } from '../ai/assessment';
export const LIMITED_MESSAGE = 'Limited search — semantic assessment unavailable.';
export function createSearch(network: Network, model?: JsonModel, unavailableReason: 'missing_credentials' | 'not_enabled' = 'missing_credentials') {
  const index = buildIndex(network);
  return async (request: SearchRequest): Promise<SearchResponse> => {
    const start = Date.now(); let criteria = interpret(request.query);
    let execution: SearchResponse['execution'] = { mode: 'degraded', reason: unavailableReason, message: LIMITED_MESSAGE };
    let assessments: Map<string, CriterionAssessment[]> | undefined;
    if (model) {
      try { criteria = await interpretWithModel(model, request.query, criteria); }
      catch (e) { if(e instanceof DemoLimitError)throw e; console.warn('Interpretation unavailable:', e instanceof ModelError ? e.message : 'unclassified'); execution = { mode: 'degraded', reason: e instanceof ModelError ? e.reason : 'invalid_output', message: LIMITED_MESSAGE }; }
    }
    const retrieved = retrieve(index, request.query, criteria, request.referenceDate);
    if (model && execution.mode === 'degraded' && (execution.reason === 'missing_credentials' || execution.reason === 'not_enabled')) {
      try {
        assessments = await assessWithModel(model, retrieved, criteria, request.query, request.referenceDate);
        execution = { mode: 'semantic', provider: model.name };
      } catch (e) { if(e instanceof DemoLimitError)throw e; console.warn('Assessment unavailable:', e instanceof ModelError ? e.message : 'unclassified'); execution = { mode: 'degraded', reason: e instanceof ModelError ? e.reason : 'invalid_output', message: LIMITED_MESSAGE }; }
    }
    const candidates: CandidateResult[] = retrieved.map(r => {
      const assessment = assessments?.get(r.person.id) ?? r.signals;
      const confirmed = execution.mode === 'semantic' && criteria.filter(c => c.required).every(c => assessment.some(a => a.criterionId === c.id && a.status === 'supported'));
      const routes = routesFor(r.person.id, request.requesterId, network, request.referenceDate);
      const supporting = assessment.filter(a => a.status === 'supported').map(a => criteria.find(c => c.id === a.criterionId)!.label);
      const excerpts = r.facts.filter(e => e.field === 'about' && e.text !== 'null').slice(0, 1);
      const evidenceIds = new Set([...assessment.flatMap(a => a.evidenceIds), ...routes.flatMap(r => r.evidenceIds), ...excerpts.map(e => e.id),
        ...r.facts.filter(e => e.field === 'headline' || e.field === 'location' || /^experience\[/.test(e.field)).map(e => e.id)]);
      return { person: { id: r.person.id, name: r.person.name, headline: r.person.headline, location: r.person.location, profileUrl: r.person.profileUrl },
        classification: confirmed ? 'confirmed' : execution.mode === 'semantic' ? 'partial' : 'keyword',
        assessments: assessment, explanation: execution.mode === 'semantic'
          ? supporting.length ? `Evidence supports: ${supporting.slice(0, 3).join('; ')}.` : 'No complete fit has been established from the supplied evidence.'
          : excerpts.length ? `Source excerpt: “${excerpts[0].text}”` : 'Keyword overlap in the supplied records. Inspect the sources; suitability is unverified.',
        limitations: [...r.person.warnings, ...assessment.filter(a => a.status === 'contradicted' || /future|Conflicting|precision|boundary/.test(a.caveat)).map(a => a.caveat)],
        routes, evidence: [...evidenceIds].map(id => network.evidence[id]), retrievalScore: r.score };
    });
    const ranked = rankCandidates(candidates, execution.mode === 'semantic');
    return { request, criteria, interpretation: execution.mode === 'semantic' ? 'Criteria interpreted and assessed against supplied evidence.' : 'Provisional keyword criteria; complex requirements and omitted modifiers need manual review.', execution,
      confirmed: ranked.filter(c => c.classification === 'confirmed').slice(0, 6),
      partial: ranked.filter(c => c.classification !== 'confirmed').slice(0, 6),
      warnings: ['Relationship evidence does not establish willingness or guarantee an introduction.', 'Group membership is the assumed route to another member.',
        ...(execution.mode === 'degraded' ? ['No confirmed matches are claimed in limited search.'] : []),
        ...(network.diagnostics.futureProfiles ? [`${network.diagnostics.futureProfiles} future-dated profiles were flagged during import; no freshness bonus is applied.`] : [])],
      metadata: { generatedAt: new Date().toISOString(), durationMs: Date.now() - start, networkPeople: index.length, retrieved: retrieved.length,
        assessed: execution.mode === 'semantic' ? retrieved.length : 0, retrievedIds: retrieved.map(c => c.person.id) } };
  };
}
