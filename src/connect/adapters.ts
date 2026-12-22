import { Student } from "../shared/models";
type Raw = Record<string, unknown>;
const str = (x: unknown) => {
  if (typeof x !== "string" || !x.trim()) throw Error("Campo vacío");
  return x.trim();
};
function number(x: unknown, max: number) {
  if (typeof x !== "number" || !Number.isFinite(x) || x < 0 || x > max)
    throw Error("Valor fuera de rango");
  return x;
}
export interface UniversitySource {
  code: string;
  list(): Promise<Student[]>;
}
export abstract class Source implements UniversitySource {
  abstract code: string;
  constructor(private url: string) {}
  abstract convert(raw: Raw): Student;
  protected map(
    id: unknown,
    doc: unknown,
    first: unknown,
    last: unknown,
    program: unknown,
    semester: unknown,
    grade: unknown,
    max: number,
    state: unknown,
    states: string[],
  ): Student {
    const status = (["Activo", "Inactivo", "Graduado"] as const)[
      states.indexOf(str(state))
    ];
    if (
      !status ||
      !Number.isInteger(semester) ||
      number(semester, 30) < 1 ||
      !str(id).startsWith("U" + this.code + "-")
    )
      throw Error("Ficha inválida");
    return {
      id: str(id),
      doc: str(doc),
      name: str(first) + " " + str(last),
      university: "Universidad " + this.code,
      career: str(program),
      semester: Number(semester),
      average: Math.round((number(grade, max) * 10000) / max) / 100,
      status,
    };
  }
  async list() {
    const r = await fetch(this.url, {
      headers: { connection: "close" },
      signal: AbortSignal.timeout(3500),
    });
    if (!r.ok) throw Error("HTTP " + r.status);
    const rows = await r.json();
    if (!Array.isArray(rows)) throw Error("Formato inválido");
    return rows.map((row) => this.convert(row));
  }
}
export class AdapterA extends Source {
  code = "A";
  convert(r: Raw) {
    return this.map(
      r.matricula,
      r.documento,
      r.nombres,
      r.apellidos,
      r.carrera,
      r.semestre,
      r.promedio,
      100,
      r.estado,
      ["ACTIVO", "INACTIVO", "GRADUADO"],
    );
  }
}
export class AdapterB extends Source {
  code = "B";
  convert(r: Raw) {
    return this.map(
      r.registration,
      r.identity,
      r.first_name,
      r.last_name,
      r.program,
      r.level,
      r.grade,
      20,
      r.status,
      ["enrolled", "inactive", "graduated"],
    );
  }
}
export class AdapterC extends Source {
  code = "C";
  convert(r: Raw) {
    return this.map(
      r.registro,
      r.identificacion,
      r.nombre,
      r.apellido,
      r.programa,
      r.periodo,
      r.nota,
      10,
      r.situacion,
      ["A", "I", "G"],
    );
  }
}
