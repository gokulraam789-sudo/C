// Department performance in the exact shape the React pages already show.
// The numbers come from the database function public.department_performance().
const DEFAULT = 75;
const round1 = (n) => Math.round(n * 10) / 10;

export async function performanceFor(pool, departmentId) {
  const p = (await pool.query('select * from department_performance($1)', [departmentId])).rows[0];
  const avg = (await pool.query(
    `select avg(extract(epoch from (resolved_at - created_at)) / 86400)::float as d
     from complaints where department_id = $1 and status = 'Resolved' and not is_fake`, [departmentId])).rows[0].d;
  const metric = (key, label, weight, value, noData, detail, noDetail) => {
    const v = noData ? DEFAULT : Number(value);
    return { key, label, weight, noData, value: round1(v), points: round1((v * weight) / 100), detail: noData ? noDetail : detail };
  };
  const metrics = [
    metric('onTime', 'On-time resolution', 35, p.on_time_score, !p.evidence_submissions,
      `${p.on_time_submissions} of ${p.evidence_submissions} evidence submissions were made by the date the department promised`,
      'No evidence submitted yet, so the default of 75 is used'),
    metric('rate', 'Resolution rate', 25, p.resolution_rate_score, !p.assigned_count,
      `${p.resolved_count} of ${p.assigned_count} assigned complaints are resolved`,
      'No assigned complaints yet, so the default of 75 is used'),
    metric('reopen', 'Low reopen rate', 20, p.low_reopen_score, !p.evidence_submissions,
      `${p.rejected_verifications} of ${p.evidence_submissions} evidence submissions were rejected by the citizen (score = 100% minus rejection rate)`,
      'No resolution attempts yet, so the default of 75 is used'),
    metric('satisfaction', 'Citizen satisfaction', 20, p.satisfaction_score, !p.total_verifications,
      `${p.confirmed_verifications} of ${p.total_verifications} citizen verifications confirmed the fix`,
      'No citizen verifications yet, so the default of 75 is used'),
  ];
  return { score: Number(p.score), metrics, assigned: p.assigned_count, resolved: p.resolved_count, avgDays: avg };
}
