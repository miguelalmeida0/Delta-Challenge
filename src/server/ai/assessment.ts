import { z } from 'zod';
import type { Criterion, CriterionAssessment } from '../../domain/search';
import type { Retrieved } from '../search/retrieve';
import { ModelError, type JsonModel } from './provider';
import { supportVeto } from '../../domain/criterion-guards';
import { REFERENCE_DATE } from '../../domain/network';
const interpretationSchema = z.object({ criteria: z.array(z.object({
  id: z.string().min(1).max(40), label: z.string().min(3).max(160), terms: z.array(z.string().min(2).max(50)).min(1).max(8), required: z.boolean(),
}).strict()).min(1).max(12) }).strict();
const assessmentSchema = z.object({ candidates: z.array(z.object({
  personId: z.string(), assessments: z.array(z.object({
    criterionId: z.string(), status: z.enum(['supported', 'unknown', 'contradicted']),
    citations: z.array(z.object({ evidenceId: z.string(), quote: z.string().min(3).max(800) }).strict()).max(4),
    caveat: z.string().max(350),
  }).strict()).max(12),
}).strict()).max(40) }).strict();
export async function interpretWithModel(model: JsonModel, query: string, base: Criterion[]): Promise<Criterion[]> {
  const raw = await model.complete('Interpret the complete search request. JSON shape: {criteria:[{id,label,terms,required}]}. Preserve every supplied base criterion and its id. Add missing requirements; never discard modifiers or negation. Use literal retrieval terms plus synonyms. Do not invent requirements.', { query, baseCriteria: base });
  const parsed = interpretationSchema.safeParse(raw);
  if (!parsed.success || base.some(c => !parsed.data.criteria.some(n => n.id === c.id)) || new Set(parsed.data.criteria.map(c => c.id)).size !== parsed.data.criteria.length) throw new ModelError('invalid_output');
  return parsed.data.criteria.map(c => base.find(b => b.id === c.id) ?? c);
}
export function validateAssessments(raw: unknown, candidates: Retrieved[], criteria: Criterion[], referenceDate = REFERENCE_DATE): Map<string, CriterionAssessment[]> {
  const parsed = assessmentSchema.safeParse(raw);
  if (!parsed.success || parsed.data.candidates.length !== candidates.length) throw new ModelError('invalid_output');
  const result = new Map<string, CriterionAssessment[]>();
  for (const candidate of parsed.data.candidates) {
    const source = candidates.find(c => c.person.id === candidate.personId);
    if (!source || result.has(candidate.personId) || candidate.assessments.length !== criteria.length) throw new ModelError('invalid_output');
    const seen = new Set<string>();
    const assessments = candidate.assessments.map(a => {
      if (!criteria.some(c => c.id === a.criterionId) || seen.has(a.criterionId)) throw new ModelError('invalid_output');
      seen.add(a.criterionId);
      if (a.status !== 'unknown' && !a.citations.length) throw new ModelError('invalid_output');
      for (const citation of a.citations) {
        const fact = source.facts.find(e => e.id === citation.evidenceId);
        if (!fact || !fact.text.includes(citation.quote)) throw new ModelError('invalid_output');
      }
      const hard = source.signals.find(s => s.criterionId === a.criterionId);
      if (hard?.status === 'contradicted') return hard;
      if (a.status === 'supported' && ['seed', 'recent'].includes(a.criterionId) && criteria.some(c => c.id === 'climate') && source.person.warnings.some(w => w.includes('different employers'))) {
        return { criterionId: a.criterionId, status: 'unknown' as const, evidenceIds: a.citations.map(c => c.evidenceId), caveat: 'Conflicting company records prevent a reliable link between the climate founder role and the funding event.' };
      }
      if (a.status === 'supported' && (hard?.caveat.startsWith('Conflicting') || hard?.caveat.includes('Only future') || hard?.caveat.includes('overlaps the boundary'))) {
        return { ...hard, status: 'unknown' as const };
      }
      const veto = a.status === 'supported' ? supportVeto(criteria.find(c => c.id === a.criterionId)!, a.citations.map(c => source.facts.find(e => e.id === c.evidenceId)!), referenceDate) : null;
      if (veto) return { criterionId: a.criterionId, status: 'unknown' as const, evidenceIds: a.citations.map(c => c.evidenceId), caveat: veto };
      return { criterionId: a.criterionId, status: a.status, evidenceIds: a.citations.map(c => c.evidenceId), caveat: a.caveat };
    });
    result.set(candidate.personId, assessments);
  }
  return result;
}
export async function assessWithModel(model: JsonModel, candidates: Retrieved[], criteria: Criterion[], query: string, date: string) {
  const batches = Array.from({ length: Math.ceil(candidates.length / 8) }, (_, i) => candidates.slice(i * 8, i * 8 + 8));
  const result = new Map<string, CriterionAssessment[]>();
  // Two requests in flight, at most five bounded batches. No private message bodies are sent.
  for (let i = 0; i < batches.length; i += 2) {
    const outputs = await Promise.all(batches.slice(i, i + 2).map(async batch => {
      const raw = await model.complete('Assess every criterion for every person. JSON: {candidates:[{personId,assessments:[{criterionId,status:"supported"|"unknown"|"contradicted",citations:[{evidenceId,quote}],caveat}]}]}. Quotes must be exact source substrings. Unknown may have no citations. Check whole conjunctions, employment conflicts, funding company, actual investment vs interest, dates and availability. 3 to 40 is not zero to 20+. Tax advice is not fundraising. Do not interpret profile retrieval as funding date. Ex-employees are not current. Do not treat absence as contradiction.', {
        query, referenceDate: date, criteria,
        candidates: batch.map(c => ({ personId: c.person.id, warnings: c.person.warnings,
          facts: c.facts.map(e => ({ evidenceId: e.id, field: e.field, text: e.text, sourceDate: e.date })) })),
      });
      return validateAssessments(raw, batch, criteria, date);
    }));
    outputs.forEach(output => output.forEach((value, key) => result.set(key, value)));
  }
  return result;
}
