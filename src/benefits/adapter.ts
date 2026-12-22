import { ServiceUnavailableException, NotFoundException } from "@nestjs/common";
import { Student, Catalog } from "../shared/models";
export interface AcademicGateway {
  find(id: string): Promise<Student>;
  list(): Promise<Catalog>;
}
export class UniConnectAdapter implements AcademicGateway {
  constructor(private base: string) {}
  private async get(path: string) {
    try {
      const r = await fetch(this.base + "/api/students" + path, {
        headers: { connection: "close" },
        signal: AbortSignal.timeout(4500),
      });
      if (r.status === 404)
        throw new NotFoundException("Matrícula desconocida");
      if (!r.ok) throw Error();
      return await r.json();
    } catch (e) {
      if (e instanceof NotFoundException) throw e;
      throw new ServiceUnavailableException(
        "UniConnect no está disponible. Reintentá la consulta.",
      );
    }
  }
  private parse(s: Student): Student {
    if (
      !s ||
      ![s.id, s.doc, s.university, s.career, s.name].every(
        (x) => typeof x === "string" && x.trim(),
      ) ||
      !Number.isFinite(s.average) ||
      s.average < 0 ||
      s.average > 100 ||
      !Number.isInteger(s.semester) ||
      s.semester < 1 ||
      !["Activo", "Inactivo", "Graduado"].includes(s.status)
    )
      throw new ServiceUnavailableException("Datos académicos incompletos");
    const { id, doc, name, career, university, semester, status, average } = s;
    return { id, doc, name, career, university, semester, status, average };
  }
  async find(id: string) {
    const s = this.parse(await this.get("/" + encodeURIComponent(id)));
    if (s.id !== id)
      throw new ServiceUnavailableException("Matrícula inconsistente");
    return s;
  }
  async list() {
    const data = await this.get("");
    if (!Array.isArray(data?.students))
      throw new ServiceUnavailableException("Catálogo inválido");
    return {
      ...data,
      students: data.students.map((x: Student) => this.parse(x)),
    } as Catalog;
  }
}
