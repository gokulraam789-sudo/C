import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, PieChart, Pie, Cell, Legend, LineChart, Line } from 'recharts';
import { STATUS_COLORS } from '../utils/helpers';

const PALETTE = ['#14306b', '#2563eb', '#0f766e', '#b45309', '#7c3aed', '#6b7280'];
const Box = ({ h = 260, label, children }) => <div style={{ height: h }} role="img" aria-label={label}><ResponsiveContainer width="100%" height="100%">{children}</ResponsiveContainer></div>;

export const StatusPie = ({ data }) => (
  <Box label="Complaints by status">
    <PieChart>
      <Pie data={data} dataKey="value" nameKey="name" innerRadius={50} outerRadius={85} paddingAngle={1}>{data.map((d) => <Cell key={d.name} fill={STATUS_COLORS[d.name]} />)}</Pie>
      <Tooltip /><Legend />
    </PieChart>
  </Box>
);

export const DepartmentBars = ({ data }) => (
  <Box label="Complaints by department">
    <BarChart data={data} layout="vertical" margin={{ left: 20 }}>
      <CartesianGrid strokeDasharray="3 3" horizontal={false} /><XAxis type="number" allowDecimals={false} /><YAxis type="category" dataKey="name" width={190} tick={{ fontSize: 12 }} />
      <Tooltip /><Bar dataKey="value" name="Complaints" fill="#14306b">{data.map((_, i) => <Cell key={i} fill={PALETTE[i % PALETTE.length]} />)}</Bar>
    </BarChart>
  </Box>
);

export const MonthlyTrend = ({ data }) => (
  <Box label="Monthly trend of reported and resolved complaints">
    <LineChart data={data}><CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="month" /><YAxis allowDecimals={false} /><Tooltip /><Legend />
      <Line type="monotone" dataKey="reported" name="Reported" stroke="#14306b" strokeWidth={2} /><Line type="monotone" dataKey="resolved" name="Resolved" stroke="#15803d" strokeWidth={2} /></LineChart>
  </Box>
);

export const DeptScoreBars = ({ data }) => (
  <Box label="Department performance scores">
    <BarChart data={data.map((d) => ({ name: d.name.split(' ')[0], score: d.score }))}>
      <CartesianGrid strokeDasharray="3 3" vertical={false} /><XAxis dataKey="name" /><YAxis domain={[0, 100]} /><Tooltip /><Bar dataKey="score" name="Score" fill="#14306b" />
    </BarChart>
  </Box>
);

export const MetricBars = ({ metrics }) => (
  <Box h={220} label="Score components">
    <BarChart data={metrics.map((m) => ({ name: m.label, value: m.value }))} layout="vertical" margin={{ left: 20 }}>
      <CartesianGrid strokeDasharray="3 3" horizontal={false} /><XAxis type="number" domain={[0, 100]} /><YAxis type="category" dataKey="name" width={140} tick={{ fontSize: 12 }} /><Tooltip /><Bar dataKey="value" name="Score" fill="#14306b" />
    </BarChart>
  </Box>
);
