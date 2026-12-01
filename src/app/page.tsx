"use client";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { api } from "@/lib/api";
import { getCache, setCache } from "@/lib/cache";
import type { SummaryResponse } from "@/lib/types";
import { Card, CardBody, CardHeader, StatCard } from "@/components/ui";
import { Button } from "@/components/controls";
import { formatPercent, gradeTone } from "@/lib/utils";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from "recharts";

const KEY = "summary";

export default function Home() {
  const [data, setData] = useState<SummaryResponse | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = async (force = false) => {
    setError("");
    if (!force) {
      const cached = getCache<SummaryResponse>(KEY);
      if (cached) { setData(cached); setLoading(false); setRefreshing(true); }
      else setLoading(true);
    } else {
      setRefreshing(true);
    }
    try {
      const res = await api.getSummary();
      setData(res);
      setCache(KEY, res);
    } catch (e) {
      if (!getCache<SummaryResponse>(KEY)) setError(e instanceof Error ? e.message : "Failed to load dashboard");
    } finally { setLoading(false); setRefreshing(false); }
  };

  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { void load(); }, []);

  const chartData = useMemo(() => (data?.students || []).map((s) => ({ name: s.name.split(" ")[0], percentage: s.percentage })), [data]);
  const topStudents = useMemo(() => [...(data?.students || [])].sort((a, b) => b.percentage - a.percentage).slice(0, 5), [data]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight text-slate-900">Dashboard</h1>
          <p className="mt-1 text-slate-600">Class overview and performance summary.{refreshing ? " Refreshing..." : ""}</p>
        </div>
        <div className="flex gap-2"><Button variant="secondary" onClick={() => load(true)} disabled={refreshing}>Refresh</Button><Link href="/students/"><Button>Manage Students</Button></Link></div>
      </div>

      {error && <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</div>}
      {loading && !data ? <div className="text-slate-500">Loading dashboard...</div> : data && (
        <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-6">
            <StatCard label="Total Students" value={data.totalStudents} />
            <StatCard label="Class Average" value={formatPercent(data.classAveragePercentage)} />
            <StatCard label="Highest" value={formatPercent(data.highestPercentage)} />
            <StatCard label="Lowest" value={formatPercent(data.lowestPercentage)} />
            <StatCard label="Passed" value={data.passed} hint=">= 40%" />
            <StatCard label="Failed" value={data.failed} />
          </div>

          <div className="grid gap-6 lg:grid-cols-5">
            <Card className="lg:col-span-3">
              <CardHeader><h2 className="font-semibold text-slate-900">Performance Overview</h2></CardHeader>
              <CardBody className="h-80">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartData} margin={{ left: -20, right: 10, top: 10, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} />
                    <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                    <YAxis domain={[0, 100]} tick={{ fontSize: 12 }} />
                    <Tooltip formatter={(v) => `${Number(v).toFixed(2)}%`} />
                    <Bar dataKey="percentage" fill="#0f766e" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </CardBody>
            </Card>

            <Card className="lg:col-span-2">
              <CardHeader><h2 className="font-semibold text-slate-900">Top Students</h2></CardHeader>
              <CardBody className="p-0">
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead className="bg-slate-50 text-left text-slate-500"><tr><th className="px-5 py-3">Name</th><th className="px-5 py-3">%</th><th className="px-5 py-3">Grade</th></tr></thead>
                    <tbody>
                      {topStudents.map((s) => (
                        <tr key={String(s.id)} className="border-t border-slate-100">
                          <td className="px-5 py-3 font-medium text-slate-800">{s.name}</td>
                          <td className="px-5 py-3 text-slate-600">{formatPercent(s.percentage)}</td>
                          <td className="px-5 py-3"><span className={`rounded-full px-2 py-1 text-xs font-medium ${gradeTone(s.grade)}`}>{s.grade}</span></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </CardBody>
            </Card>
          </div>
        </>
      )}
    </div>
  );
}
