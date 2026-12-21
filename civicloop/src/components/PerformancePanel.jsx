import { Card, ScoreBar } from './ui';
import { MetricBars } from './Charts';

/** Shows the score out of 100 and exactly how each part was calculated from real records. */
export default function PerformancePanel({ perf }) {
  return (
    <div className="space-y-4">
      <Card>
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div><p className="text-sm text-gray-600">Overall performance score</p><p className="font-heading text-5xl font-bold text-navy">{perf.score}<span className="text-xl text-gray-500"> / 100</span></p></div>
          <p className="text-sm text-gray-600">{perf.resolved} resolved of {perf.assigned} assigned{perf.avgDays != null && ` · average ${perf.avgDays.toFixed(1)} days to resolve`}</p>
        </div>
        <div className="mt-3"><ScoreBar value={perf.score} /></div>
      </Card>
      <Card title="How the score is calculated" pad={false}>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead><tr><th className="th">Metric</th><th className="th">Weight</th><th className="th">Result</th><th className="th">Points</th><th className="th">Calculation</th></tr></thead>
            <tbody>
              {perf.metrics.map((m) => (
                <tr key={m.key}><td className="td font-bold">{m.label}</td><td className="td">{m.weight}%</td><td className="td">{m.value}%</td><td className="td">{m.points}</td><td className="td text-gray-700">{m.detail}</td></tr>
              ))}
              <tr><td className="td font-bold" colSpan={3}>Total</td><td className="td font-bold">{perf.score}</td><td className="td text-xs text-gray-600">Metrics without data score 75. On-time uses the date the department promised when it accepted the complaint.</td></tr>
            </tbody>
          </table>
        </div>
      </Card>
      <Card title="Score components"><MetricBars metrics={perf.metrics} /></Card>
    </div>
  );
}
