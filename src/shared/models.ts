export type Student = {
  id: string;
  doc: string;
  name: string;
  university: string;
  career: string;
  semester: number;
  average: number;
  status: "Activo" | "Inactivo" | "Graduado";
};
export type Rule = {
  id: "excelencia" | "academica" | "descuento";
  name: string;
  minimum: number;
  semester: number;
  percent: number;
};
export type Result = {
  student: Student;
  rule: Rule;
  reasons: string[];
  eligible: boolean;
};
export type RequestRecord = Result & {
  id: string;
  created: string;
  state: "En revisión" | "Aprobada" | "Rechazada";
  note: string;
  closed?: string;
};
export type Portfolio = {
  rules: Rule[];
  requests: RequestRecord[];
  version: number;
};
export type Catalog = { students: Student[]; updated: string; version: number };
