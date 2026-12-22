import {
  BadRequestException,
  Controller,
  Get,
  Inject,
  NotFoundException,
  Param,
  Post,
  Query,
  ServiceUnavailableException,
} from "@nestjs/common";
import { Catalog, Student } from "../shared/models";
import { Store } from "../shared/store";
import { UniversitySource } from "./adapters";
export const normalize = (x: string) =>
  x
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim()
    .toLowerCase();
export class AcademicRepository {
  constructor(private store: Store) {}
  read() {
    return this.store.get<Catalog>("catalog");
  }
  async replace(students: Student[]) {
    const old = await this.read();
    const v = old?.version ?? 0;
    const next = {
      students,
      version: v + 1,
      updated: new Date().toISOString(),
    };
    await this.store.save("catalog", next, v);
    return next;
  }
}
export class CatalogService {
  constructor(
    private sources: UniversitySource[],
    private repo: AcademicRepository,
  ) {}
  async sync() {
    const results = await Promise.allSettled(this.sources.map((s) => s.list()));
    const failed = this.sources.filter(
      (_, i) => results[i].status === "rejected",
    );
    if (failed.length)
      throw new ServiceUnavailableException(
        "No se pudo actualizar " +
          failed.map((x) => x.code).join(", ") +
          ". Se conserva la última sincronización completa.",
      );
    const rows = results.flatMap((r) =>
      r.status === "fulfilled" ? r.value : [],
    );
    if (new Set(rows.map((x) => x.id)).size !== rows.length)
      throw new ServiceUnavailableException("Hay matrículas duplicadas.");
    return this.repo.replace(rows);
  }
  async list(q: Record<string, string> = {}) {
    const c = await this.repo.read();
    if (!c) throw new ServiceUnavailableException("Catálogo sin sincronizar");
    if (Object.values(q).some((x) => typeof x !== "string"))
      throw new BadRequestException("Parámetro inválido");
    const min = Number(q.min ?? 0);
    if (!Number.isFinite(min) || min < 0 || min > 100)
      throw new BadRequestException("Promedio inválido");
    return {
      ...c,
      students: c.students.filter(
        (s) =>
          normalize([s.name, s.doc, s.id].join(" ")).includes(
            normalize(q.q ?? ""),
          ) &&
          (!q.university || s.university === q.university) &&
          (!q.status || s.status === q.status) &&
          (!q.career || s.career === q.career) &&
          s.average >= min,
      ),
    };
  }
}
@Controller("api")
export class CatalogController {
  constructor(@Inject(CatalogService) private catalog: CatalogService) {}
  @Post("sync") sync() {
    return this.catalog.sync();
  }
  @Get("students") list(@Query() q: Record<string, string>) {
    return this.catalog.list(q);
  }
  @Get("academic-records/document/:doc") async document(
    @Param("doc") doc: string,
  ) {
    return (await this.catalog.list()).students.filter((s) => s.doc === doc);
  }
  @Get("students/:id") async one(@Param("id") id: string) {
    const s = (await this.catalog.list()).students.find((s) => s.id === id);
    if (!s) throw new NotFoundException("Matrícula inexistente");
    return s;
  }
}
