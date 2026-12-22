export type StudentInput = Omit<Student, "id" | "local">;
export type Student = {
  local?: boolean;
  revision?: number;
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
  id: string;
  kind?: "excelencia" | "academica" | "descuento";
  paused?: boolean;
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

export function kindOf(r: Rule): NonNullable<Rule["kind"]> {
  return (
    r.kind ??
    (r.id === "academica"
      ? "academica"
      : r.id === "descuento"
        ? "descuento"
        : "excelencia")
  );
}
