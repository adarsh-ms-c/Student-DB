"use client";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { getCache, setCache } from "@/lib/cache";
import type { ClassPerformanceResponse, SubjectAnalysis, SubjectAnalysisResponse } from "@/lib/types";
import { Card, CardBody, CardHeader, StatCard } from "@/components/ui";
import { Button, Select } from "@/components/controls";
import { formatPercent } from "@/lib/utils";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, Legend } from "recharts";

const CK = "classPerformance";
const SK = "listStudentsSubjects";

export default function AnalyticsPage() {
  const [classData, setClassData] = useState<ClassPerformanceResponse | null>(null);
  const [subjects, setSubjects] = useState<string[]>([]);
  const [selected, setSelected] = useState("");
  const [analysis, setAnalysis] = useState<SubjectAnalysis[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  const load = async (subject = "", force = false) => {
    setError("");
    const aKey = `subjectAnalysis:${subject || "all"}`;
    if (!force) {
      const cc = getCache<ClassPerformanceResponse>(CK);
      const ac = getCache<SubjectAnalysisResponse>(aKey);
      const sc = getCache<string[]>(SK);
      if (cc) setClassData(cc);
      if (ac) setAnalysis(ac.subjects || []);
      if (sc) setSubjects(sc);
      if (cc && ac) { setLoading(false); setRefreshing(true); } else setLoading(true);
    } else { setRefreshing(true); }
    try {
      const [cp, sa, ls] = await Promise.all([api.getClassPerformance(), api.getSubjectAnalysis(subject || undefined), api.listStudents()]);
      setClassData(cp); setAnalysis(sa.subjects || []); setSubjects(ls.subjects || []);
      setCache(CK, cp); setCache(aKey, sa); setCache(SK, ls.subjects || []); setCache("listStudents", ls);
    } catch (e) {
      const cc = getCache<ClassPerformanceResponse>(CK); const ac = getCache<SubjectAnalysisResponse>(aKey);
      if (!cc || !ac) setError(e instanceof Error ? e.message : "Failed to load analytics");
    } finally { setLoading(false); setRefreshing(false); }
  };

  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { void load(); }, []);
  const onSubjectChange = (v: string) => { setSelected(v); void load(v); };

  const selectedAnalysis = selected ? analysis.find((a) => a.subject === selected) : null;
  const subjectChart = (selected ? analysis.filter((a) => a.subject === selected) : analysis).map((a) => ({ name: a.subject.length > 14 ? a.subject.slice(0, 14) + "…" : a.subject, Average: a.averageMark, Highest: a.highestMark, Lowest: a.lowestMark }));
  const classChart = (classData?.classes || []).map((c) => ({ name: c.class, Average: c.averagePercentage, Highest: c.highestPercentage, Lowest: c.lowestPercentage }));

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div><h1 className="text-3xl font-semibold tracking-tight text-slate-900">Analytics</h1><p className="mt-1 text-slate-600">Class and subject performance insights.{refreshing ? " Refreshing..." : ""}</p></div>
        <Button variant="secondary" onClick={() => load(selected, true)} disabled={refreshing}>Refresh</Button>
      </div>
      {error && <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</div>}
      {loading && !classData ? <div className="text-slate-500">Loading analytics...</div> : <>
        <section className="space-y-4">
          <h2 className="text-xl font-semibold text-slate-900">Class Performance</h2>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
            {(classData?.classes || []).map((c) => <StatCard key={c.class} label={c.class} value={formatPercent(c.averagePercentage)} hint={`${c.studentCount} students · ${c.passed} passed`} />)}
          </div>
          <div className="grid gap-6 lg:grid-cols-2">
            <Card><CardHeader><h3 className="font-semibold">Class Comparison</h3></CardHeader><CardBody className="h-80"><ResponsiveContainer width="100%" height="100%"><BarChart data={classChart}><CartesianGrid strokeDasharray="3 3" vertical={false} /><XAxis dataKey="name" tick={{fontSize:12}} /><YAxis domain={[0,100]} tick={{fontSize:12}} /><Tooltip /><Legend /><Bar dataKey="Average" fill="#0f766e" radius={[4,4,0,0]} /><Bar dataKey="Highest" fill="#0ea5e9" radius={[4,4,0,0]} /><Bar dataKey="Lowest" fill="#f59e0b" radius={[4,4,0,0]} /></BarChart></ResponsiveContainer></CardBody></Card>
            <Card><CardHeader><h3 className="font-semibold">Class Breakdown</h3></CardHeader><CardBody className="p-0"><div className="overflow-x-auto"><table className="w-full text-sm"><thead className="bg-slate-50 text-left text-slate-500"><tr><th className="px-5 py-3">Class</th><th className="px-5 py-3">Count</th><th className="px-5 py-3">Avg</th><th className="px-5 py-3">High</th><th className="px-5 py-3">Low</th><th className="px-5 py-3">Pass/Fail</th></tr></thead><tbody>{(classData?.classes || []).map((c) => <tr key={c.class} className="border-t border-slate-100"><td className="px-5 py-3 font-medium">{c.class}</td><td className="px-5 py-3">{c.studentCount}</td><td className="px-5 py-3">{formatPercent(c.averagePercentage)}</td><td className="px-5 py-3">{formatPercent(c.highestPercentage)}</td><td className="px-5 py-3">{formatPercent(c.lowestPercentage)}</td><td className="px-5 py-3">{c.passed}/{c.failed}</td></tr>)}</tbody></table></div></CardBody></Card>
          </div>
        </section>

        <section className="space-y-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"><h2 className="text-xl font-semibold text-slate-900">Subject Analysis</h2><div className="w-full sm:w-64"><Select value={selected} onChange={(e) => onSubjectChange(e.target.value)}><option value="">All subjects</option>{subjects.map((s) => <option key={s} value={s}>{s}</option>)}</Select></div></div>
          {selectedAnalysis && <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5"><StatCard label="Average" value={selectedAnalysis.averageMark} /><StatCard label="Highest" value={selectedAnalysis.highestMark} /><StatCard label="Lowest" value={selectedAnalysis.lowestMark} /><StatCard label="Passed" value={selectedAnalysis.passCount} /><StatCard label="Failed" value={selectedAnalysis.failCount} /></div>}
          <div className="grid gap-6 lg:grid-cols-2">
            <Card><CardHeader><h3 className="font-semibold">Subject Marks</h3></CardHeader><CardBody className="h-80"><ResponsiveContainer width="100%" height="100%"><BarChart data={subjectChart}><CartesianGrid strokeDasharray="3 3" vertical={false} /><XAxis dataKey="name" tick={{fontSize:11}} interval={0} angle={-15} textAnchor="end" height={55} /><YAxis tick={{fontSize:12}} /><Tooltip /><Legend /><Bar dataKey="Average" fill="#0f766e" radius={[4,4,0,0]} /><Bar dataKey="Highest" fill="#0ea5e9" radius={[4,4,0,0]} /><Bar dataKey="Lowest" fill="#f59e0b" radius={[4,4,0,0]} /></BarChart></ResponsiveContainer></CardBody></Card>
            <Card><CardHeader><h3 className="font-semibold">{selected ? `${selected} - Students` : "Subject Summary"}</h3></CardHeader><CardBody className="p-0"><div className="overflow-x-auto max-h-80"><table className="w-full text-sm"><thead className="sticky top-0 bg-slate-50 text-left text-slate-500"><tr>{selected ? <><th className="px-5 py-3">Student</th><th className="px-5 py-3">Class</th><th className="px-5 py-3">Mark</th><th className="px-5 py-3">%</th></> : <><th className="px-5 py-3">Subject</th><th className="px-5 py-3">Avg</th><th className="px-5 py-3">High</th><th className="px-5 py-3">Low</th><th className="px-5 py-3">Pass/Fail</th></>}</tr></thead><tbody>
              {selected && selectedAnalysis ? selectedAnalysis.students.map((s) => <tr key={String(s.id)} className="border-t border-slate-100"><td className="px-5 py-3 font-medium">{s.name}</td><td className="px-5 py-3">{s.class}</td><td className="px-5 py-3">{s.mark}</td><td className="px-5 py-3">{formatPercent(s.percentage)}</td></tr>) : analysis.map((a) => <tr key={a.subject} className="border-t border-slate-100"><td className="px-5 py-3 font-medium">{a.subject}</td><td className="px-5 py-3">{a.averageMark}</td><td className="px-5 py-3">{a.highestMark}</td><td className="px-5 py-3">{a.lowestMark}</td><td className="px-5 py-3">{a.passCount}/{a.failCount}</td></tr>)}
            </tbody></table></div></CardBody></Card>
          </div>
        </section>
      </>}
    </div>
  );
}
