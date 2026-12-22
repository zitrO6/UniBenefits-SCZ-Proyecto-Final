import {
  HttpException,
  ServiceUnavailableException,
  NotFoundException,
} from "@nestjs/common";
import { Student, Catalog, StudentInput } from "../shared/models";
export interface AcademicGateway {
  register(input: StudentInput, id?: string): Promise<Student>;
  find(id: string): Promise<Student>;
  list(): Promise<Catalog>;
}
export class UniConnectAdapter implements AcademicGateway {
  constructor(private base: string) {}
  private async get(path: string, method = "GET", input?: StudentInput) {
    try {
      const r = await fetch(this.base + "/api/students" + path, {
        method,
        body: input ? JSON.stringify(input) : undefined,
        headers: { connection: "close", "Content-Type": "application/json" },
        signal: AbortSignal.timeout(4500),
      });
      if ([400, 409].includes(r.status))
        throw new HttpException((await r.json()).message, r.status);
      if (r.status === 404)
        throw new NotFoundException("Matrícula desconocida");
      if (!r.ok) throw Error();
      return await r.json();
    } catch (e) {
      if (e instanceof HttpException) throw e;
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
    return {
      id,
      doc,
      name,
      career,
      university,
      semester,
      status,
      average,
      ...(s.local ? { local: true, revision: s.revision } : {}),
    };
  }
  async register(input: StudentInput, id?: string) {
    if (id !== undefined && !/^U[ABC]-\d{4}-\d{3,}$/.test(id))
      throw new NotFoundException("Matrícula desconocida");
    return this.parse(
      await this.get(id ? "/" + id : "", id ? "PATCH" : "POST", input),
    );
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
