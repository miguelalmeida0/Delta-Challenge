import type { MemberId, Network, Relationship } from '../../domain/network';
import type { RouteRecommendation } from '../../domain/search';
const generic = /thanks for connecting|congrats|happy birthday|great to e-meet|good to meet you at the event/i;
export function scoreRelationship(rel: Relationship, network: Network, referenceDate: string) {
  const unique = [...new Map(rel.interactions.map(m => [`${m.date}|${m.direction}|${m.text.trim()}`, m])).values()];
  const substantive = unique.filter(m => !generic.test(m.text) && m.date.slice(0, 10) <= referenceDate && !Number.isNaN(Date.parse(m.date)));
  const reciprocal = substantive.some(m => m.direction === 'in') && substantive.some(m => m.direction === 'out');
  const days = new Set(substantive.map(m => m.date.slice(0, 10))).size;
  const recent = substantive.some(m => Date.parse(`${referenceDate}T23:59:59Z`) - Date.parse(m.date) <= 180 * 86400000);
  const contexts = rel.contextIds.map(id => network.evidence[id]);
  const close = contexts.some(e => /close friend|family|godfather|worked together|football sundays|neighbour/i.test(e.text));
  const score = (close ? 40 : contexts.length ? 8 : 0) + (reciprocal ? 20 + Math.min(days, 8) * 2 + (recent ? 5 : 0) : Math.min(days, 2));
  const explanation = contexts.length ? 'Contact notes record explicit relationship context; inspect the source before approaching.'
    : reciprocal ? `Substantive messages in both directions across ${days} distinct days${recent ? ', including within the last 180 days' : ''}.`
    : 'Connection recorded; insufficient evidence to assess relationship strength.';
  return { score, explanation, strength: close ? 'context' as const : reciprocal ? 'reciprocal' as const : 'limited' as const,
    evidenceIds: [...new Set([...rel.contextIds, ...substantive.map(m => m.evidenceId), ...rel.evidenceIds.slice(0, 1)])] };
}
export function routesFor(personId: string, requesterId: MemberId, network: Network, date: string): RouteRecommendation[] {
  return network.relationships.filter(r => r.personId === personId).map(r => ({ memberId: r.memberId,
    direct: r.memberId === requesterId, ...scoreRelationship(r, network, date) }))
    .sort((a, b) => Number(b.direct) - Number(a.direct) || b.score - a.score || a.memberId.localeCompare(b.memberId));
}
