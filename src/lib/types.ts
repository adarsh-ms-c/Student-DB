export type MarksMap = Record<string, number>;

export interface Student {
  id: number | string;
  name: string;
  class: string;
  marks: MarksMap;
  maxMarksPerSubject: number;
  date: string;
  totalMark: number;
  totalMaxMark: number;
  percentage: number;
  grade: string;
}

export interface ApiBaseResponse {
  success: boolean;
  error?: string;
  message?: string;
}

export interface ListStudentsResponse extends ApiBaseResponse {
  count: number;
  subjects: string[];
  students: Student[];
}

export interface StudentResponse extends ApiBaseResponse {
  student: Student;
}

export interface SummaryResponse extends ApiBaseResponse {
  totalStudents: number;
  classAveragePercentage: number;
  highestPercentage: number;
  lowestPercentage: number;
  passed: number;
  failed: number;
  students: Student[];
}

export interface SubjectAnalysis {
  subject: string;
  studentCount: number;
  averageMark: number;
  highestMark: number;
  lowestMark: number;
  passCount: number;
  failCount: number;
  averagePercentage: number;
  students: Array<{ id: number | string; name: string; class: string; mark: number; percentage: number }>;
}

export interface SubjectAnalysisResponse extends ApiBaseResponse {
  subjects: SubjectAnalysis[];
}

export interface ClassPerformance {
  class: string;
  studentCount: number;
  averagePercentage: number;
  highestPercentage: number;
  lowestPercentage: number;
  passed: number;
  failed: number;
  students: Student[];
}

export interface ClassPerformanceResponse extends ApiBaseResponse {
  classes: ClassPerformance[];
}

export interface MutationResponse extends ApiBaseResponse {
  id?: number | string;
  student?: Student;
}
