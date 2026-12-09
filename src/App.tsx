import React, { useState } from 'react';
import {
  Brain,
  Hammer,
  ShieldAlert,
  Sparkles,
  Calendar,
  Users,
  IndianRupee,
  Download,
  CheckCircle2,
  XCircle,
  Clock,
  AlertTriangle,
  Loader2,
  CheckSquare,
  Square,
} from 'lucide-react';
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer } from 'recharts';
import type {
  AgentStatus,
  ChecklistItem,
  EventInput,
  EventPlanResponse,
} from './types';

const BUDGET_COLORS = [
  '#3b82f6', // electric blue
  '#8b5cf6', // purple
  '#06b6d4', // cyan
  '#ec4899', // pink
  '#10b981', // emerald
  '#f59e0b', // amber
  '#6366f1', // indigo
  '#64748b', // slate
];

const INITIAL_AGENTS: AgentStatus[] = [
  { name: 'MASTER MIND', role: 'Strategist', state: 'idle', detail: 'Awaiting event brief' },
  { name: 'WORKHORSE', role: 'Executor', state: 'idle', detail: 'Ready to build plan' },
  { name: "DEVIL'S ADVOCATE", role: 'Reviewer', state: 'idle', detail: 'Standing by to audit' },
];

export default function App() {
  const today = new Date().toISOString().split('T')[0];
  const [form, setForm] = useState<EventInput>({
    eventType: 'Tech Hackathon',
    eventDate: new Date(Date.now() + 14 * 86400000).toISOString().split('T')[0],
    budget: 150000,
    guests: 80,
    durationDays: 2,
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [agents, setAgents] = useState<AgentStatus[]>(INITIAL_AGENTS);
  const [plan, setPlan] = useState<EventPlanResponse | null>(null);
  const [checklist, setChecklist] = useState<ChecklistItem[]>([]);

  const validateInput = (): string | null => {
    if (!form.eventType.trim()) return 'Event type is required.';
    if (!form.eventDate) return 'Event date is required.';
    if (form.eventDate < today) return 'Event date cannot be in the past.';
    if (!Number.isFinite(form.budget) || form.budget <= 0) return 'Budget must be a positive number.';
    if (!Number.isInteger(form.guests) || form.guests <= 0) return 'Number of guests must be a positive integer.';
    if (!Number.isInteger(form.durationDays) || form.durationDays < 1 || form.durationDays > 14) {
      return 'Duration must be between 1 and 14 days.';
    }
    return null;
  };

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    const validationError = validateInput();
    if (validationError) {
      setError(validationError);
      return;
    }

    setError(null);
    setLoading(true);
    setPlan(null);
    setAgents([
      { name: 'MASTER MIND', role: 'Strategist', state: 'working', detail: 'Analyzing requirements...' },
      { name: 'WORKHORSE', role: 'Executor', state: 'working', detail: 'Generating schedule, budget & checklist...' },
      { name: "DEVIL'S ADVOCATE", role: 'Reviewer', state: 'working', detail: 'Auditing & validating plan...' },
    ]);

    try {
      const res = await fetch('/api/plan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to generate event plan.');
      }

      const result = data as EventPlanResponse;
      setPlan(result);
      setChecklist(result.checklist);

      const approved = result.review.approved && result.validationPassed;
      setAgents([
        { name: 'MASTER MIND', role: 'Strategist', state: 'done', detail: `${result.strategy.tasks.length} strategic tasks assigned` },
        { name: 'WORKHORSE', role: 'Executor', state: 'done', detail: `Completed in ${result.review.attempts} attempt(s)` },
        {
          name: "DEVIL'S ADVOCATE",
          role: 'Reviewer',
          state: approved ? 'done' : 'rejected',
          detail: approved ? 'Plan verified & approved' : `${result.review.issues.length} issue(s) flagged`,
        },
      ]);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unexpected error occurred.';
      setError(msg);
      setAgents([
        { name: 'MASTER MIND', role: 'Strategist', state: 'error', detail: 'Halted' },
        { name: 'WORKHORSE', role: 'Executor', state: 'error', detail: 'Halted' },
        { name: "DEVIL'S ADVOCATE", role: 'Reviewer', state: 'error', detail: 'Halted' },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const toggleChecklistItem = (id: string) => {
    setChecklist((prev) =>
      prev.map((item) =>
        item.id === id
          ? { ...item, status: item.status === 'Done' ? 'Pending' : 'Done' }
          : item
      )
    );
  };

  const handleExport = () => {
    if (!plan) return;
    const exportData = { ...plan, checklist, input: form };
    const blob = new Blob([JSON.stringify(exportData, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `eventpilot-${form.eventType.toLowerCase().replace(/\s+/g, '-')}-${form.eventDate}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const budgetData = plan
    ? Object.entries(plan.budgetSplit).map(([key, value]) => ({
        name: key.charAt(0).toUpperCase() + key.slice(1),
        value,
      }))
    : [];

  const totalAllocated = budgetData.reduce((sum, item) => sum + item.value, 0);
  const isApproved = Boolean(plan && plan.review.approved && plan.validationPassed);

  return (
    <div className="min-h-screen bg-[#060918] text-slate-100 p-4 md:p-8">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <header className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-slate-800/80 pb-5">
          <div>
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-xl bg-gradient-to-br from-purple-600 to-blue-500 shadow-lg shadow-purple-500/20">
                <Sparkles className="w-6 h-6 text-white" />
              </div>
              <h1 className="text-2xl md:text-3xl font-bold tracking-tight bg-gradient-to-r from-white via-blue-100 to-purple-300 bg-clip-text text-transparent">
                EventPilot
              </h1>
              {plan?.isDemo && (
                <span className="px-2.5 py-0.5 text-xs font-semibold rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/40">
                  DEMO MODE (No API Key)
                </span>
              )}
            </div>
            <p className="text-sm text-slate-400 mt-1">
              Three Agents. One Perfectly Planned Event.
            </p>
          </div>

          {plan && (
            <button
              onClick={handleExport}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-sm font-medium transition shadow-lg shadow-blue-600/20 cursor-pointer"
            >
              <Download className="w-4 h-4" />
              Export Plan (JSON)
            </button>
          )}
        </header>

        {/* Input Form */}
        <form onSubmit={handleGenerate} className="glass rounded-2xl p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-4 items-end">
          <div>
            <label className="block text-xs font-medium text-slate-400 mb-1.5">Event Type</label>
            <input
              type="text"
              value={form.eventType}
              onChange={(e) => setForm({ ...form, eventType: e.target.value })}
              placeholder="e.g. Wedding, Hackathon"
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900/80 border border-slate-700/70 text-sm focus:outline-none focus:border-blue-500"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-400 mb-1.5 flex items-center gap-1">
              <Calendar className="w-3.5 h-3.5 text-blue-400" /> Event Date
            </label>
            <input
              type="date"
              min={today}
              value={form.eventDate}
              onChange={(e) => setForm({ ...form, eventDate: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900/80 border border-slate-700/70 text-sm focus:outline-none focus:border-blue-500"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-400 mb-1.5 flex items-center gap-1">
              <IndianRupee className="w-3.5 h-3.5 text-purple-400" /> Budget (INR)
            </label>
            <input
              type="number"
              min={1}
              value={form.budget}
              onChange={(e) => setForm({ ...form, budget: Number(e.target.value) })}
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900/80 border border-slate-700/70 text-sm focus:outline-none focus:border-blue-500"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-400 mb-1.5 flex items-center gap-1">
              <Users className="w-3.5 h-3.5 text-cyan-400" aria-hidden="true" /> Guests
            </label>
            <input
              type="number"
              min={1}
              value={form.guests}
              onChange={(e) => setForm({ ...form, guests: Number(e.target.value) })}
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900/80 border border-slate-700/70 text-sm focus:outline-none focus:border-blue-500"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-400 mb-1.5">Duration (Days)</label>
            <input
              type="number"
              min={1}
              max={14}
              value={form.durationDays}
              onChange={(e) => setForm({ ...form, durationDays: Number(e.target.value) })}
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900/80 border border-slate-700/70 text-sm focus:outline-none focus:border-blue-500"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 px-4 rounded-xl bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-500 hover:to-blue-500 disabled:opacity-50 font-semibold text-sm flex items-center justify-center gap-2 transition shadow-lg shadow-purple-600/25 cursor-pointer"
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
            {loading ? 'Orchestrating...' : 'Generate Event Plan'}
          </button>
        </form>

        {error && (
          <div className="p-4 rounded-xl bg-red-500/10 border border-red-500/30 text-red-300 text-sm flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Three Agent Status Cards */}
        <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {agents.map((agent) => {
            const Icon =
              agent.name === 'MASTER MIND'
                ? Brain
                : agent.name === 'WORKHORSE'
                ? Hammer
                : ShieldAlert;

            const badgeColor =
              agent.state === 'done'
                ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30'
                : agent.state === 'working'
                ? 'bg-blue-500/20 text-blue-300 border-blue-500/30'
                : agent.state === 'rejected' || agent.state === 'error'
                ? 'bg-red-500/20 text-red-300 border-red-500/30'
                : 'bg-slate-800 text-slate-400 border-slate-700';

            return (
              <div key={agent.name} className="glass rounded-2xl p-4 flex items-start gap-3.5">
                <div className="p-2.5 rounded-xl bg-slate-900 border border-slate-800 text-purple-400">
                  <Icon className="w-5 h-5" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-semibold text-sm text-white truncate">{agent.name}</h3>
                    <span className={`text-[11px] px-2 py-0.5 rounded-full border uppercase font-medium ${badgeColor}`}>
                      {agent.state}
                    </span>
                  </div>
                  <p className="text-xs text-slate-400">{agent.role}</p>
                  <p className="text-xs text-slate-300 mt-1.5">{agent.detail}</p>
                </div>
              </div>
            );
          })}
        </section>

        {/* Results Dashboard */}
        {plan && (
          <div className="space-y-6">
            {/* Review Status Banner */}
            <div
              className={`rounded-2xl p-4 border flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                isApproved
                  ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-200'
                  : 'bg-red-500/10 border-red-500/30 text-red-200'
              }`}
            >
              <div className="flex items-start gap-3">
                {isApproved ? (
                  <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
                ) : (
                  <XCircle className="w-5 h-5 text-red-400 shrink-0 mt-0.5" />
                )}
                <div>
                  <div className="font-semibold text-sm">
                    Review Status: {isApproved ? 'APPROVED' : 'REJECTED / NEEDS REVISION'} (Attempts: {plan.review.attempts}/3)
                  </div>
                  <p className="text-xs opacity-90 mt-0.5">{plan.review.summary}</p>
                  {plan.review.issues.length > 0 && (
                    <ul className="list-disc list-inside text-xs mt-1.5 space-y-0.5">
                      {plan.review.issues.map((issue, idx) => (
                        <li key={idx}>{issue}</li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
              <div className="text-xs font-mono bg-slate-950/50 px-3 py-1.5 rounded-lg border border-white/10 shrink-0">
                Allocated: ₹{totalAllocated.toLocaleString('en-IN')} / ₹{form.budget.toLocaleString('en-IN')} | Remaining: ₹{(form.budget - totalAllocated).toLocaleString('en-IN')}
              </div>
            </div>

            {/* Budget Donut + Activity Timeline */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Budget Donut Chart */}
              <div className="glass rounded-2xl p-5">
                <h2 className="text-base font-semibold mb-4">Budget Split (INR)</h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
                  <div className="h-56">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={budgetData}
                          dataKey="value"
                          nameKey="name"
                          cx="50%"
                          cy="50%"
                          innerRadius={52}
                          outerRadius={82}
                          paddingAngle={3}
                        >
                          {budgetData.map((_, i) => (
                            <Cell key={i} fill={BUDGET_COLORS[i % BUDGET_COLORS.length]} />
                          ))}
                        </Pie>
                        <Tooltip
                          formatter={(value: number) => `₹${value.toLocaleString('en-IN')}`}
                          contentStyle={{
                            backgroundColor: '#0f172a',
                            borderColor: '#334155',
                            borderRadius: '0.75rem',
                            fontSize: '12px',
                          }}
                        />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                  <div className="space-y-2 text-xs">
                    {budgetData.map((item, i) => (
                      <div key={item.name} className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <span
                            className="w-2.5 h-2.5 rounded-full"
                            style={{ backgroundColor: BUDGET_COLORS[i % BUDGET_COLORS.length] }}
                          />
                          <span className="text-slate-300">{item.name}</span>
                        </div>
                        <span className="font-mono text-slate-100">
                          ₹{item.value.toLocaleString('en-IN')} ({form.budget > 0 ? Math.round((item.value / form.budget) * 100) : 0}%)
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Activity Timeline */}
              <div className="glass rounded-2xl p-5">
                <h2 className="text-base font-semibold mb-4">Agent Activity Timeline</h2>
                <div className="space-y-3 max-h-60 overflow-y-auto pr-1">
                  {plan.activityLog.map((log) => (
                    <div key={log.id} className="flex items-start gap-3 text-xs border-l-2 border-slate-700 pl-3 py-0.5">
                      <div className="flex-1">
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-blue-300">{log.agent}</span>
                          {log.attempt && (
                            <span className="text-[10px] px-1.5 py-0.2 rounded bg-slate-800 text-slate-300">
                              Attempt {log.attempt}
                            </span>
                          )}
                          <span className="text-slate-500 ml-auto">{log.timestamp}</span>
                        </div>
                        <p className="text-slate-300 mt-0.5">{log.action}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Schedule Table + Interactive Checklist */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Schedule Table */}
              <div className="glass rounded-2xl p-5">
                <div className="flex items-center justify-between gap-2 mb-4">
                  <h2 className="text-base font-semibold flex items-center gap-2">
                    <Clock className="w-4 h-4 text-blue-400" aria-hidden="true" /> Event Schedule
                  </h2>
                  <span className="text-xs font-mono text-blue-300 bg-blue-500/10 border border-blue-500/20 px-2.5 py-1 rounded-lg">
                    {form.eventDate} · {form.durationDays}d
                  </span>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-slate-800 text-slate-400">
                        <th className="pb-2 font-medium">Day</th>
                        <th className="pb-2 font-medium">Time</th>
                        <th className="pb-2 font-medium">Activity</th>
                        <th className="pb-2 font-medium text-right">Duration</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/60">
                      {plan.schedule.map((row, idx) => (
                        <tr key={idx} className="hover:bg-slate-800/30">
                          <td className="py-2.5 text-purple-300 whitespace-nowrap pr-3">{row.day || 'Day 1'}</td>
                          <td className="py-2.5 font-mono text-blue-300 whitespace-nowrap pr-3">{row.time}</td>
                          <td className="py-2.5 text-slate-200 pr-3">{row.activity}</td>
                          <td className="py-2.5 text-slate-400 text-right whitespace-nowrap">{row.duration}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Interactive Checklist */}
              <div className="glass rounded-2xl p-5">
                <h2 className="text-base font-semibold mb-4">Action Checklist</h2>
                <div className="space-y-2.5 max-h-80 overflow-y-auto pr-1">
                  {checklist.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => toggleChecklistItem(item.id)}
                      className="w-full text-left flex items-start gap-3 p-2.5 rounded-xl bg-slate-900/60 hover:bg-slate-800/60 border border-slate-800/80 transition cursor-pointer"
                    >
                      {item.status === 'Done' ? (
                        <CheckSquare className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                      ) : (
                        <Square className="w-4 h-4 text-slate-500 shrink-0 mt-0.5" />
                      )}
                      <div className="flex-1 min-w-0">
                        <p className={`text-xs font-medium ${item.status === 'Done' ? 'line-through text-slate-500' : 'text-slate-200'}`}>
                          {item.task}
                        </p>
                        <div className="flex items-center gap-2 mt-1 text-[11px]">
                          <span
                            className={`px-1.5 py-0.2 rounded ${
                              item.priority === 'High'
                                ? 'bg-red-500/20 text-red-300'
                                : item.priority === 'Medium'
                                ? 'bg-amber-500/20 text-amber-300'
                                : 'bg-slate-700 text-slate-300'
                            }`}
                          >
                            {item.priority}
                          </span>
                          <span className="text-slate-500">Due: {item.dueDate}</span>
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
