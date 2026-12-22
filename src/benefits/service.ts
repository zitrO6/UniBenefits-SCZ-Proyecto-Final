import {
  BadRequestException,
  ConflictException,
  NotFoundException,
  Body,
  Controller,
  Get,
  Inject,
  Param,
  Patch,
  Post,
} from "@nestjs/common";
import { randomUUID } from "node:crypto";
import { Store } from "../shared/store";
import {
  StudentInput,
  Portfolio,
  RequestRecord,
  Rule,
  kindOf,
} from "../shared/models";
import { AcademicGateway } from "./adapter";
import { defaults, evaluate } from "./strategies";
export class BenefitRepository {
  constructor(private store: Store) {}
  async read(): Promise<Portfolio> {
    return (
      (await this.store.get<Portfolio>("benefits")) ?? {
        version: 0,
        requests: [],
        rules: structuredClone(defaults),
      }
    );
  }
  async commit(p: Portfolio) {
    await this.store.save(
      "benefits",
      { ...p, version: p.version + 1 },
      p.version,
    );
  }
}
const valid = (n: number, min: number, max: number) =>
  Number.isInteger(n) && n >= min && n <= max;
export class BenefitService {
  constructor(
    readonly repo: BenefitRepository,
    readonly gateway: AcademicGateway,
  ) {}
  async assess(
    body: { id: string; rule: string; version?: number },
    save = false,
  ) {
    if (
      !/^U[ABC]-\d{4}-\d{3,}$/.test(String(body?.id)) ||
      typeof body.id !== "string"
    )
      throw new BadRequestException("Matrícula inválida");
    const p = await this.repo.read(),
      rule = p.rules.find((r) => r.id === body.rule);
    if (!rule) throw new NotFoundException("Beneficio inexistente");
    if (save && body.version !== undefined && p.version !== body.version)
      throw new ConflictException(
        "El catálogo de beneficios cambió. Cerrá y actualizá antes de continuar.",
      );
    const result = evaluate(await this.gateway.find(body.id), rule);
    if (!save) return result;
    if (!result.eligible)
      throw new BadRequestException(result.reasons.join(" "));
    if (
      p.requests.some(
        (x) =>
          x.student.id === body.id &&
          x.rule.id === rule.id &&
          x.state !== "Rechazada",
      )
    )
      throw new ConflictException(
        "Ya hay una solicitud vigente para esta matrícula y beneficio.",
      );
    const req: RequestRecord = {
      ...result,
      id: randomUUID(),
      created: new Date().toISOString(),
      state: "En revisión",
      note: "",
    };
    p.requests.unshift(req);
    await this.repo.commit(p);
    return req;
  }
  async configure(id: string | null, body: Rule & { version: number }) {
    const p = await this.repo.read();
    if (body?.version !== p.version)
      throw new ConflictException(
        "Se registraron otros cambios. Cerrá y actualizá los datos.",
      );
    const previous = p.rules.find((r) => r.id === id);
    if (id !== null && !previous)
      throw new NotFoundException("Beneficio inexistente");
    const name =
      typeof body.name === "string"
        ? body.name.trim().replace(/\s+/g, " ")
        : previous?.name;
    const kind = previous ? kindOf(previous) : body.kind;
    if (
      !name ||
      name.length < 3 ||
      name.length > 55 ||
      !kind ||
      !["academica", "excelencia", "descuento"].includes(kind) ||
      !valid(body.minimum, 0, 100) ||
      !valid(body.percent, 1, 100) ||
      (kind === "academica" && !valid(body.semester, 1, 30)) ||
      (body.paused !== undefined && typeof body.paused !== "boolean")
    )
      throw new BadRequestException(
        "Revisá el nombre y los requisitos del beneficio.",
      );
    if (
      p.rules.some(
        (r) =>
          r.id !== id &&
          r.name.localeCompare(name, "es", { sensitivity: "base" }) === 0,
      )
    )
      throw new ConflictException("Ya existe un beneficio con ese nombre.");
    const next: Rule = {
      id: id ?? randomUUID(),
      kind,
      name,
      minimum: body.minimum,
      semester: kind === "academica" ? body.semester : 1,
      percent: body.percent,
      paused: body.paused ?? previous?.paused ?? false,
    };
    if (previous) Object.assign(previous, next);
    else p.rules.push(next);
    await this.repo.commit(p);
    return next;
  }
  async resolve(id: string, b: { state: string; note: string }) {
    const p = await this.repo.read(),
      r = p.requests.find((x) => x.id === id);
    if (!r) throw new NotFoundException("Solicitud inexistente");
    if (r.state !== "En revisión")
      throw new ConflictException("La solicitud ya fue resuelta.");
    if (
      (b?.state !== "Aprobada" && b?.state !== "Rechazada") ||
      typeof b.note !== "string" ||
      b.note.trim().length < 3 ||
      b.note.length > 300
    )
      throw new BadRequestException(
        "Indicá la decisión y un motivo de 3 a 300 caracteres.",
      );
    r.note = b.note.trim();
    r.state = b.state;
    r.closed = new Date().toISOString();
    await this.repo.commit(p);
    return r;
  }
}
@Controller("api")
export class BenefitsController {
  constructor(@Inject(BenefitService) private service: BenefitService) {}
  @Get("portfolio") portfolio() {
    return this.service.repo.read();
  }
  @Post("students") add(@Body() body: StudentInput) {
    return this.service.gateway.register(body);
  }
  @Patch("students/:id") edit(
    @Param("id") id: string,
    @Body() body: StudentInput,
  ) {
    return this.service.gateway.register(body, id);
  }
  @Get("students") list() {
    return this.service.gateway.list();
  }
  @Post("evaluate") evaluate(
    @Body() body: { id: string; rule: string; version?: number },
  ) {
    return this.service.assess(body);
  }
  @Post("requests") submit(
    @Body() body: { id: string; rule: string; version?: number },
  ) {
    return this.service.assess(body, true);
  }
  @Patch("requests/:id") resolve(
    @Param("id") id: string,
    @Body() body: { state: string; note: string },
  ) {
    return this.service.resolve(id, body);
  }
  @Post("rules") create(@Body() body: Rule & { version: number }) {
    return this.service.configure(null, body);
  }
  @Patch("rules/:id") configure(
    @Param("id") id: string,
    @Body() body: Rule & { version: number },
  ) {
    return this.service.configure(id, body);
  }
}
