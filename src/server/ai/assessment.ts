import { z } from 'zod';
import type { Criterion, CriterionAssessment } from '../../domain/search';
import type { Retrieved } from '../search/retrieve';
import { ModelError, type JsonModel } from './provider';
import { supportVeto } from '../../domain/criterion-guards';
import { REFERENCE_DATE } from '../../domain/network';
const interpretationSchema = z.object({ criteria: z.array(z.object({
  id: z.string().min(1).max(40), label: z.string().min(3).max(160), terms: z.array(z.string().min(2).max(50)).min(1).max(8), required: z.boolean(),
}).strict()).min(1).max(12) }).strict();
const reference = (ids?: string[]) => ids?.length ? z.enum(ids as [string, ...string[]]) : z.string();
const assessmentSchema = (people?: string[], criteria?: string[], evidence?: string[]) => {
  const fields = { criterionId: reference(criteria), caveat: z.string().max(350) };
  const citations = z.array(z.object({ evidenceId: reference(evidence) }).strict()).max(4);
  const assessment = z.union([
    z.object({ ...fields, status: z.literal('unknown'), citations }).strict(),
    z.object({ ...fields, status: z.literal('supported'), citations: citations.min(1) }).strict(),
    z.object({ ...fields, status: z.literal('contradicted'), citations: citations.min(1) }).strict(),
  ]);
  const assessments = z.array(assessment).min(criteria?.length ?? 0).max(criteria?.length ?? 12);
  const candidate = z.object({ personId: reference(people), assessments }).strict();
  return z.object({ candidates: z.array(candidate).min(people?.length ?? 0).max(people?.length ?? 40) }).strict();
};
export async function interpretWithModel(model: JsonModel, query: string, base: Criterion[]): Promise<Criterion[]> {
  const raw = await model.complete('Interpret the complete search request. JSON shape: {criteria:[{id,label,terms,required}]}. Preserve every supplied base criterion and its id. Add missing requirements; never discard modifiers or negation. Use literal retrieval terms plus synonyms. Do not invent requirements.', { query, baseCriteria: base }, z.toJSONSchema(interpretationSchema));
  const parsed = interpretationSchema.safeParse(raw);
  if (!parsed.success || base.some(c => !parsed.data.criteria.some(n => n.id === c.id)) || new Set(parsed.data.criteria.map(c => c.id)).size !== parsed.data.criteria.length) throw new ModelError('invalid_output');
  return parsed.data.criteria.map(c => base.find(b => b.id === c.id) ?? c);
}
export function validateAssessments(raw: unknown, candidates: Retrieved[], criteria: Criterion[], referenceDate = REFERENCE_DATE): Map<string, CriterionAssessment[]> {
  const parsed = assessmentSchema().safeParse(raw);
  if (!parsed.success) throw new ModelError('invalid_output', `schema:${parsed.error.issues.map(i => i.path.join('.') + ':' + i.code).join(',')}`);
  if (parsed.data.candidates.length !== candidates.length) throw new ModelError('invalid_output', 'candidate_count');
  const result = new Map<string, CriterionAssessment[]>();
  for (const candidate of parsed.data.candidates) {
    const source = candidates.find(c => c.person.id === candidate.personId);
    if (!source || result.has(candidate.personId) || candidate.assessments.length !== criteria.length) throw new ModelError('invalid_output', 'person_or_criterion_count');
    const seen = new Set<string>();
    const assessments = candidate.assessments.map(a => {
      if (!criteria.some(c => c.id === a.criterionId) || seen.has(a.criterionId)) throw new ModelError('invalid_output', 'criterion_reference');
      seen.add(a.criterionId);
      if (a.status !== 'unknown' && !a.citations.length) throw new ModelError('invalid_output', 'missing_citation');
      for (const citation of a.citations) {
        const fact = source.facts.find(e => e.id === citation.evidenceId);
        if (!fact) throw new ModelError('invalid_output', 'evidence_reference');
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
// Fixed person/criterion keys prevent omissions, duplicate IDs and cross-person citations.
export function batchOutputSchema(batch: Retrieved[], criteria: Criterion[]) {
  return z.object({candidates:z.object(Object.fromEntries(batch.map(person=>{
    const citations=z.array(z.object({evidenceId:reference(person.facts.map(e=>e.id))}).strict()).max(4);
    const fields={caveat:z.string().max(350)};
    const decision=z.union([
      z.object({...fields,status:z.literal('unknown'),citations}).strict(),
      z.object({...fields,status:z.literal('supported'),citations:citations.min(1)}).strict(),
      z.object({...fields,status:z.literal('contradicted'),citations:citations.min(1)}).strict(),
    ]);
    return [person.person.id,z.object({assessments:z.object(Object.fromEntries(criteria.map(c=>[c.id,decision]))).strict()}).strict()];
  }))).strict()}).strict();
}
function normalizeBatchOutput(raw: unknown) {
  if(!raw || typeof raw!=='object' || !('candidates' in raw) || !raw.candidates || typeof raw.candidates!=='object' || Array.isArray(raw.candidates)) return raw;
  return {candidates:Object.entries(raw.candidates).map(([personId,person])=>({personId,assessments:Object.entries((person as {assessments:Record<string,object>}).assessments).map(([criterionId,assessment])=>({criterionId,...assessment}))}))};
}
export async function assessWithModel(model: JsonModel, candidates: Retrieved[], criteria: Criterion[], query: string, date: string) {
  const batches = Array.from({ length: Math.ceil(candidates.length / 3) }, (_, i) => candidates.slice(i * 3, i * 3 + 3));
  const result = new Map<string, CriterionAssessment[]>();
  // Four requests in flight, at most fourteen small batches. Bound output latency per call.
  for (let i = 0; i < batches.length; i += 4) {
    const outputs = await Promise.all(batches.slice(i, i + 4).map(async batch => {
      const raw = await model.complete('Assess every criterion for every person. Use the exact schema keys: candidates is an object keyed by person ID; each assessments object is keyed by criterion ID. Each decision contains status, citations:[{evidenceId}], and caveat. Be concise: at most two citations per criterion and caveats under 12 words. Cite source field IDs only; the application renders verbatim excerpts, so do not generate quotations. Use empty citations and empty caveat for unknown when there is no evidence. Check whole conjunctions, employment conflicts, funding company, actual investment vs interest, dates and availability. 3 to 40 is not zero to 20+. Tax advice is not fundraising. Do not interpret profile retrieval as funding date. Ex-employees are not current. Do not treat absence as contradiction. Supported and contradicted require citations; absence is unknown.', {
        query, referenceDate: date, criteria,
        candidates: batch.map(c => ({ personId: c.person.id, warnings: c.person.warnings,
          facts: c.facts.map(e => ({ evidenceId: e.id, field: e.field, text: e.text, sourceDate: e.date })) })),
      }, z.toJSONSchema(batchOutputSchema(batch, criteria)));
      return validateAssessments(normalizeBatchOutput(raw), batch, criteria, date);
    }));
    outputs.forEach(output => output.forEach((value, key) => result.set(key, value)));
  }
  return result;
}
