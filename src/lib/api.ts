import { API_BASE_URL } from "./config";
import type {
  ApiBaseResponse,
  ClassPerformanceResponse,
  ListStudentsResponse,
  MarksMap,
  MutationResponse,
  StudentResponse,
  SubjectAnalysisResponse,
  SummaryResponse,
} from "./types";

type QueryValue = string | number | undefined | null;

async function parseResponse<T extends ApiBaseResponse>(res: Response): Promise<T> {
  const text = await res.text();
  let data: T;
  try {
    data = JSON.parse(text) as T;
  } catch {
    throw new Error("Invalid API response");
  }
  if (!res.ok) throw new Error(data.error || data.message || `Request failed (${res.status})`);
  if (!data.success) throw new Error(data.error || data.message || "API request failed");
  return data;
}

async function get<T extends ApiBaseResponse>(action: string, params: Record<string, QueryValue> = {}) {
  const url = new URL(API_BASE_URL);
  url.searchParams.set("action", action);
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== null && String(v) !== "") url.searchParams.set(k, String(v));
  }
  const res = await fetch(url.toString(), { method: "GET" });
  return parseResponse<T>(res);
}

async function post<T extends ApiBaseResponse>(body: Record<string, unknown>) {
  const res = await fetch(API_BASE_URL, {
    method: "POST",
    // Use text/plain to avoid CORS preflight issues with Apps Script web apps.
    headers: { "Content-Type": "text/plain;charset=utf-8" },
    body: JSON.stringify(body),
  });
  return parseResponse<T>(res);
}

export const api = {
  listStudents: () => get<ListStudentsResponse>("listStudents"),
  getStudent: (id: string | number) => get<StudentResponse>("getStudent", { id }),
  getSummary: () => get<SummaryResponse>("getSummary"),
  getSubjectAnalysis: (subject?: string) => get<SubjectAnalysisResponse>("getSubjectAnalysis", { subject }),
  getClassPerformance: (className?: string) => get<ClassPerformanceResponse>("getClassPerformance", { class: className }),
  addStudent: (payload: { name: string; class: string; marks: MarksMap; maxMarks: number }) =>
    post<MutationResponse>({ action: "addStudent", ...payload }),
  updateStudent: (payload: { id: string | number; name?: string; class?: string; date?: string }) =>
    post<MutationResponse>({ action: "updateStudent", ...payload }),
  updateMarks: (payload: { id: string | number; marks?: MarksMap; subject?: string; mark?: number }) =>
    post<MutationResponse>({ action: "updateMarks", ...payload }),
  addSubject: (payload: { subjectName: string; maxMarks?: number }) =>
    post<MutationResponse>({ action: "addSubject", ...payload }),
  deleteStudent: (id: string | number) => post<MutationResponse>({ action: "deleteStudent", id }),
};

export type Api = typeof api;
