import { DAY } from './helpers';

const NO_DATA_DEFAULT = 75;

/**
 * Performance score out of 100, calculated from real complaint records.
 * On-time 35% | Resolution rate 25% | Low reopen rate 20% | Citizen satisfaction 20%.
 * Any metric with no data gets 75. On-time = evidence submitted on or before the date the department promised when it accepted.
 */
export function computePerformance(list) {
  const resolved = list.filter((c) => c.status === 'Resolved');
  const submittedAt = (c) => [...c.history].reverse().find((h) => h.status === 'Resolution Submitted')?.at;
  const onTime = resolved.filter((c) => { const t = submittedAt(c); return t && c.expectedCompletion && new Date(t) <= new Date(c.expectedCompletion); }).length;
  const reached = list.filter((c) => c.history.some((h) => h.status === 'Resolution Submitted'));
  const reopened = reached.filter((c) => c.reopenCount > 0).length;
  const decisions = list.flatMap((c) => c.verifications);
  const confirmed = decisions.filter((v) => v.decision === 'confirmed').length;

  const metrics = [
    {
      key: 'onTime', label: 'On-time resolution', weight: 35, noData: !resolved.length,
      value: resolved.length ? (onTime / resolved.length) * 100 : NO_DATA_DEFAULT,
      detail: resolved.length
        ? `${onTime} of ${resolved.length} resolved complaints had evidence submitted by the date the department promised`
        : 'No resolved complaints yet, so the default of 75 is used',
    },
    {
      key: 'rate', label: 'Resolution rate', weight: 25, noData: !list.length,
      value: list.length ? (resolved.length / list.length) * 100 : NO_DATA_DEFAULT,
      detail: list.length
        ? `${resolved.length} of ${list.length} assigned complaints are resolved`
        : 'No assigned complaints yet, so the default of 75 is used',
    },
    {
      key: 'reopen', label: 'Low reopen rate', weight: 20, noData: !reached.length,
      value: reached.length ? (1 - reopened / reached.length) * 100 : NO_DATA_DEFAULT,
      detail: reached.length
        ? `${reopened} of ${reached.length} complaints with submitted evidence were reopened (score = 100% minus reopen rate)`
        : 'No resolution attempts yet, so the default of 75 is used',
    },
    {
      key: 'satisfaction', label: 'Citizen satisfaction', weight: 20, noData: !decisions.length,
      value: decisions.length ? (confirmed / decisions.length) * 100 : NO_DATA_DEFAULT,
      detail: decisions.length
        ? `${confirmed} of ${decisions.length} citizen verifications confirmed the fix`
        : 'No citizen verifications yet, so the default of 75 is used',
    },
  ].map((m) => ({ ...m, value: Math.round(m.value * 10) / 10, points: Math.round(((m.value * m.weight) / 100) * 10) / 10 }));

  const score = Math.round(metrics.reduce((s, m) => s + (m.value * m.weight) / 100, 0) * 10) / 10;
  const avgDays = resolved.length
    ? resolved.reduce((s, c) => s + (new Date(c.resolvedAt) - new Date(c.createdAt)) / DAY, 0) / resolved.length
    : null;
  return { score, metrics, assigned: list.length, resolved: resolved.length, avgDays };
}
