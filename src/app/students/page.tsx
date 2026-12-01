"use client";
import { Suspense, useEffect, useMemo, useState } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { api } from "@/lib/api";
import { clearAnalyticsCache, getCache, setCache } from "@/lib/cache";
import type { ListStudentsResponse, MarksMap, Student } from "@/lib/types";
import { Card, CardBody, CardHeader, StatCard } from "@/components/ui";
import { Button, Input, Label, Select } from "@/components/controls";
import { Modal } from "@/components/Modal";
import { formatDate, formatPercent, gradeTone, normalizeClassName } from "@/lib/utils";

const KEY = "listStudents";
type FormState = { name: string; class: string; maxMarks: string; marks: Record<string, string> };
function emptyForm(subjects: string[], s?: Student): FormState {
  const marks: Record<string, string> = {};
  subjects.forEach((sub) => (marks[sub] = String(s?.marks?.[sub] ?? 0)));
  return { name: s?.name ?? "", class: normalizeClassName(s?.class) || "B.Com", maxMarks: String(s?.maxMarksPerSubject ?? 100), marks };
}

function StudentsPageContent() {
  const [students, setStudents] = useState<Student[]>([]);
  const [subjects, setSubjects] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [query, setQuery] = useState("");
  const [classFilter, setClassFilter] = useState("all");
  const [sort, setSort] = useState("pct-desc");
  const [modal, setModal] = useState<null | "add" | "edit" | "subject" | "delete" | "view">(null);
  const [active, setActive] = useState<Student | null>(null);
  const [form, setForm] = useState<FormState>(emptyForm([]));
  const [subjectName, setSubjectName] = useState("");
  const [saving, setSaving] = useState(false);
  const searchParams = useSearchParams();
  const router = useRouter();

  const apply = (res: ListStudentsResponse) => { setStudents(res.students || []); setSubjects(res.subjects || []); };
  const load = async (force = false) => {
    setError("");
    if (!force) {
      const cached = getCache<ListStudentsResponse>(KEY);
      if (cached) { apply(cached); setLoading(false); setRefreshing(true); }
      else setLoading(true);
    } else { setRefreshing(true); }
    try { const res = await api.listStudents(); apply(res); setCache(KEY, res); }
    catch (e) { if (!getCache<ListStudentsResponse>(KEY)) setError(e instanceof Error ? e.message : "Failed to load students"); }
    finally { setLoading(false); setRefreshing(false); }
  };
  // eslint-disable-next-line react-hooks/set-state-in-effect, react-hooks/exhaustive-deps
  useEffect(() => { void load(); }, []);
  const selectedId = searchParams.get("id");

  const classes = useMemo(() => Array.from(new Set(students.map((s) => normalizeClassName(s.class)).filter(Boolean))).sort(), [students]);
  const filtered = useMemo(() => {
    let list = [...students]; const q = query.toLowerCase().trim();
    if (q) list = list.filter((s) => s.name.toLowerCase().includes(q) || String(s.id).includes(q));
    if (classFilter !== "all") list = list.filter((s) => normalizeClassName(s.class) === classFilter);
    list.sort((a, b) => sort === "pct-desc" ? b.percentage - a.percentage : sort === "pct-asc" ? a.percentage - b.percentage : sort === "name" ? a.name.localeCompare(b.name) : Number(a.id) - Number(b.id));
    return list;
  }, [students, query, classFilter, sort]);

  const close = () => { setModal(null); if (searchParams.get("id")) router.replace("/students/"); };
  const openAdd = () => { setForm(emptyForm(subjects)); setModal("add"); };
  const openEdit = (s: Student) => { setActive(s); setForm(emptyForm(subjects, s)); setModal("edit"); };
  const viewStudent = selectedId ? students.find((x) => String(x.id) === String(selectedId)) || active : active;
  const openView = (s: Student) => { setActive(s); setModal("view"); router.replace(`/students/?id=${s.id}`); };
  const toMarks = (): MarksMap => { const m: MarksMap = {}; for (const sub of subjects) m[sub] = Number(form.marks[sub] ?? 0); return m; };
  const run = async (fn: () => Promise<void>, msg: string) => {
    setSaving(true); setError(""); setNotice("");
    try { await fn(); clearAnalyticsCache(); await load(true); setNotice(msg); close(); }
    catch (e) { setError(e instanceof Error ? e.message : "Action failed"); }
    finally { setSaving(false); }
  };

  const submitEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!active) return;
    await run(async () => {
      await api.updateStudent({ id: active.id, name: form.name.trim(), class: form.class.trim() });
      await api.updateMarks({ id: active.id, marks: toMarks() });
    }, "Student updated.");
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div><h1 className="text-3xl font-semibold tracking-tight text-slate-900">Students</h1><p className="mt-1 text-slate-600">Manage student records and marks.{refreshing ? " Refreshing..." : ""}</p></div>
        <div className="flex flex-wrap gap-2"><Button variant="secondary" onClick={() => { setSubjectName(""); setModal("subject"); }}>Add Subject</Button><Button onClick={openAdd}>Add Student</Button></div>
      </div>
      {error && <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</div>}
      {notice && <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">{notice}</div>}
      <div className="grid gap-4 sm:grid-cols-3"><StatCard label="Students" value={students.length} /><StatCard label="Subjects" value={subjects.length} /><StatCard label="Class Avg" value={formatPercent(students.length ? students.reduce((a, s) => a + s.percentage, 0) / students.length : 0)} /></div>
      <Card>
        <CardHeader className="flex flex-col gap-3 lg:flex-row lg:items-center">
          <Input placeholder="Search name or ID..." value={query} onChange={(e) => setQuery(e.target.value)} className="lg:max-w-xs" />
          <Select value={classFilter} onChange={(e) => setClassFilter(e.target.value)} className="lg:max-w-[180px]"><option value="all">All classes</option>{classes.map((c) => <option key={c} value={c}>{c}</option>)}</Select>
          <Select value={sort} onChange={(e) => setSort(e.target.value)} className="lg:max-w-[180px]"><option value="pct-desc">% High-Low</option><option value="pct-asc">% Low-High</option><option value="name">Name</option><option value="id">ID</option></Select>
          <div className="flex-1" /><Button variant="secondary" onClick={() => load(true)} disabled={refreshing}>Refresh</Button>
        </CardHeader>
        <CardBody className="p-0"><div className="overflow-x-auto"><table className="w-full min-w-[720px] text-sm"><thead className="bg-slate-50 text-left text-slate-500"><tr><th className="px-5 py-3">ID</th><th className="px-5 py-3">Name</th><th className="px-5 py-3">Class</th><th className="px-5 py-3">Total</th><th className="px-5 py-3">%</th><th className="px-5 py-3">Grade</th><th className="px-5 py-3">Actions</th></tr></thead><tbody>
          {loading && !students.length ? <tr><td className="px-5 py-8 text-slate-500" colSpan={7}>Loading students...</td></tr> : filtered.length === 0 ? <tr><td className="px-5 py-8 text-slate-500" colSpan={7}>No students found.</td></tr> : filtered.map((s) => (
            <tr key={String(s.id)} onClick={() => openView(s)} className="cursor-pointer border-t border-slate-100 hover:bg-slate-50/60">
              <td className="px-5 py-3 text-slate-600">{s.id}</td>
              <td className="px-5 py-3 font-medium text-slate-900"><button onClick={(e) => { e.stopPropagation(); openView(s); }} className="text-left hover:text-teal-700 hover:underline">{s.name}</button></td>
              <td className="px-5 py-3 text-slate-600">{normalizeClassName(s.class)}</td>
              <td className="px-5 py-3 text-slate-600">{s.totalMark}/{s.totalMaxMark}</td>
              <td className="px-5 py-3 text-slate-600">{formatPercent(s.percentage)}</td>
              <td className="px-5 py-3"><span className={`rounded-full px-2 py-1 text-xs font-medium ${gradeTone(s.grade)}`}>{s.grade}</span></td>
              <td className="px-5 py-3"><div className="flex flex-wrap gap-1.5"><Button size="sm" variant="secondary" onClick={(e) => { e.stopPropagation(); openView(s); }}>View/Edit</Button><Button size="sm" variant="danger" onClick={(e) => { e.stopPropagation(); setActive(s); setModal("delete"); }}>Delete</Button></div></td>
            </tr>))}
        </tbody></table></div></CardBody>
      </Card>

      <Modal open={modal === "add"} title="Add Student" onClose={close} wide><form className="space-y-4" onSubmit={(e) => { e.preventDefault(); run(() => api.addStudent({ name: form.name.trim(), class: form.class.trim(), maxMarks: Number(form.maxMarks), marks: toMarks() }).then(() => undefined), "Student added."); }}>
        <div className="grid gap-4 sm:grid-cols-3"><div><Label>Name</Label><Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required /></div><div><Label>Class</Label><Input value={form.class} onChange={(e) => setForm({ ...form, class: e.target.value })} required /></div><div><Label>Max Marks / Subject</Label><Input type="number" min={1} value={form.maxMarks} onChange={(e) => setForm({ ...form, maxMarks: e.target.value })} required /></div></div>
        <div><div className="mb-2 text-sm font-medium text-slate-700">Marks</div><div className="grid gap-3 sm:grid-cols-2">{subjects.map((sub) => <div key={sub}><Label>{sub}</Label><Input type="number" min={0} max={Number(form.maxMarks || 100)} value={form.marks[sub] ?? "0"} onChange={(e) => setForm({ ...form, marks: { ...form.marks, [sub]: e.target.value } })} /></div>)}</div></div>
        <div className="flex justify-end gap-2"><Button type="button" variant="secondary" onClick={close}>Cancel</Button><Button type="submit" disabled={saving}>{saving ? "Saving..." : "Add Student"}</Button></div></form></Modal>

      <Modal open={modal === "edit"} title={`Edit Student${active ? ` - ${active.name}` : ""}`} onClose={close} wide><form className="space-y-4" onSubmit={submitEdit}>
        <div className="grid gap-4 sm:grid-cols-2"><div><Label>Name</Label><Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required /></div><div><Label>Class</Label><Input value={form.class} onChange={(e) => setForm({ ...form, class: e.target.value })} required /></div></div>
        <div><div className="mb-2 text-sm font-medium text-slate-700">Marks</div><div className="grid gap-3 sm:grid-cols-2">{subjects.map((sub) => <div key={sub}><Label>{sub}</Label><Input type="number" min={0} max={Number(active?.maxMarksPerSubject || form.maxMarks || 100)} value={form.marks[sub] ?? "0"} onChange={(e) => setForm({ ...form, marks: { ...form.marks, [sub]: e.target.value } })} /></div>)}</div></div>
        <div className="flex justify-end gap-2"><Button type="button" variant="secondary" onClick={close}>Cancel</Button><Button type="submit" disabled={saving}>{saving ? "Saving..." : "Save Changes"}</Button></div></form></Modal>

      <Modal open={modal === "subject"} title="Add Subject" onClose={close}><form className="space-y-4" onSubmit={(e) => { e.preventDefault(); run(() => api.addSubject({ subjectName: subjectName.trim() }).then(() => { setSubjectName(""); }), "Subject added."); }}>
        <div><Label>Subject Name</Label><Input value={subjectName} onChange={(e) => setSubjectName(e.target.value)} required /></div>
        <div className="flex justify-end gap-2"><Button type="button" variant="secondary" onClick={close}>Cancel</Button><Button type="submit" disabled={saving}>{saving ? "Saving..." : "Add Subject"}</Button></div></form></Modal>

      <Modal open={modal === "delete"} title="Delete Student" onClose={close}><p className="text-sm text-slate-600">Delete <span className="font-medium text-slate-900">{active?.name}</span>? This action cannot be undone.</p><div className="mt-5 flex justify-end gap-2"><Button variant="secondary" onClick={close}>Cancel</Button><Button variant="danger" onClick={() => active && run(() => api.deleteStudent(active.id).then(() => undefined), "Student deleted.")} disabled={saving}>{saving ? "Deleting..." : "Delete"}</Button></div></Modal>

      <Modal open={(modal === "view" || (!!selectedId && modal === null)) && !!viewStudent} title="Student Details" onClose={close} wide>{viewStudent && <div className="space-y-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between"><div><div className="text-xl font-semibold text-slate-900">{viewStudent.name}</div><div className="text-sm text-slate-500">{normalizeClassName(viewStudent.class)} · ID {viewStudent.id} · {formatDate(viewStudent.date)}</div></div><span className={`rounded-full px-3 py-1 text-sm font-medium ${gradeTone(viewStudent.grade)}`}>{viewStudent.grade}</span></div>
        <div className="grid gap-3 sm:grid-cols-3"><StatCard label="Total" value={`${viewStudent.totalMark}/${viewStudent.totalMaxMark}`} /><StatCard label="Percentage" value={formatPercent(viewStudent.percentage)} /><StatCard label="Max / Subject" value={viewStudent.maxMarksPerSubject} /></div>
        <div className="overflow-x-auto rounded-xl border border-slate-200"><table className="w-full text-sm"><thead className="bg-slate-50 text-left text-slate-500"><tr><th className="px-4 py-3">Subject</th><th className="px-4 py-3">Mark</th><th className="px-4 py-3">%</th></tr></thead><tbody>{subjects.map((sub) => { const m = Number(viewStudent.marks?.[sub] ?? 0); const pct = viewStudent.maxMarksPerSubject ? (m / viewStudent.maxMarksPerSubject) * 100 : 0; return <tr key={sub} className="border-t border-slate-100"><td className="px-4 py-3">{sub}</td><td className="px-4 py-3">{m}</td><td className="px-4 py-3">{formatPercent(pct)}</td></tr>; })}</tbody></table></div>
        <div className="flex justify-end gap-2"><Button variant="secondary" onClick={close}>Close</Button><Button onClick={() => openEdit(viewStudent)}>Edit</Button></div>
      </div>}</Modal>
    </div>
  );
}

export default function StudentsPage() {
  return <Suspense fallback={<div className="text-slate-500">Loading students...</div>}><StudentsPageContent /></Suspense>;
}
