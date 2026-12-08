import { neon } from '@neondatabase/serverless';
import { randomUUID } from 'node:crypto';
export class DemoLimitError extends Error {}
export async function acquireDemoLease(): Promise<() => Promise<void>> {
  if (!process.env.VERCEL && process.env.AVA_DEMO_MODE !== 'true') return async()=>{};
  if (!process.env.DATABASE_URL) throw new DemoLimitError('Demo limits are unavailable. Search is paused.');
  const sql=neon(process.env.DATABASE_URL);const lease=randomUUID();
  try {
    const rows=await sql`UPDATE ava_demo_limits SET
      day=(current_timestamp AT TIME ZONE 'Europe/Berlin')::date,
      used_today=CASE WHEN day=(current_timestamp AT TIME ZONE 'Europe/Berlin')::date THEN used_today+1 ELSE 1 END,
      total=total+1, busy_until=now()+interval '5 minutes', lease_id=${lease}
      WHERE id='delta-demo' AND expires_at>now() AND total<50 AND busy_until<=now()
      AND (day<>(current_timestamp AT TIME ZONE 'Europe/Berlin')::date OR used_today<20)
      RETURNING total`;
    if (!rows.length) throw new DemoLimitError('The demo is busy, expired, or has reached its usage limit. Only one search can run at a time; limits are 20 per day and 50 total.');
    return async()=>{await sql`UPDATE ava_demo_limits SET busy_until=now(), lease_id=NULL WHERE id='delta-demo' AND lease_id=${lease}`;};
  } catch(e) {if(e instanceof DemoLimitError)throw e;throw new DemoLimitError('The usage-limit service is unavailable. Search is paused.');}
}
// Reserve a conservative upper bound BEFORE each provider call, including retries.
// $1/M input bytes and $4/M output tokens exceed the verified $0.40/$1.60 token rates.
// UTF-8 bytes bound text token counts; an extra 1,024 covers message framing.
export function reservationMicrousd(inputBytes:number, outputTokens:number) { return Math.ceil(inputBytes+1024+outputTokens*4); }
export function settledMicrousd(usage:unknown,inputBytes:number,outputTokens:number):number|null {
  if(!usage || typeof usage!=='object')return null;
  const u=usage as {prompt_tokens?:number;completion_tokens?:number};
  if(!Number.isSafeInteger(u.prompt_tokens)||!Number.isSafeInteger(u.completion_tokens)||u.prompt_tokens!<0||u.completion_tokens!<0||u.prompt_tokens!>inputBytes+1024||u.completion_tokens!>outputTokens)return null;
  return u.prompt_tokens!+u.completion_tokens!*4;
}
export async function reserveModelBudget(model:string,inputBytes:number,outputTokens:number):Promise<((usage:unknown)=>Promise<void>)|undefined> {
  if (!process.env.VERCEL && process.env.AVA_DEMO_MODE !== 'true') return;
  if(model!=='gpt-4.1-mini' || !process.env.DATABASE_URL)throw new DemoLimitError('Demo model or budget configuration is unavailable.');
  const amount=reservationMicrousd(inputBytes,outputTokens), id=randomUUID();
  const sql=neon(process.env.DATABASE_URL);
  try {
    const rows=await sql`WITH admitted AS (
      UPDATE ava_demo_limits SET reserved_microusd=reserved_microusd+${amount}
      WHERE id='delta-demo' AND expires_at>now() AND reserved_microusd+${amount}<=10000000 RETURNING id
    ) INSERT INTO ava_ai_reservations(id,reserved) SELECT ${id},${amount} FROM admitted RETURNING id`;
    if(!rows.length)throw new DemoLimitError('The demo has reached its $10 AI reservation budget or expired. AI search is paused.');
  }catch(e){if(e instanceof DemoLimitError)throw e;throw new DemoLimitError('The AI budget service is unavailable. Search is paused.');}
  return async usage=>{
    const charged=settledMicrousd(usage,inputBytes,outputTokens);if(charged===null)return;
    // Idempotent receipt settlement: pending attempts remain fully reserved on any failure.
    await sql`WITH settled AS (
      UPDATE ava_ai_reservations SET charged=${charged} WHERE id=${id} AND charged IS NULL
      RETURNING reserved-charged AS refund
    ) UPDATE ava_demo_limits SET reserved_microusd=reserved_microusd-(SELECT coalesce(sum(refund),0) FROM settled)
      WHERE id='delta-demo'`.catch(()=>undefined);
  };
}
