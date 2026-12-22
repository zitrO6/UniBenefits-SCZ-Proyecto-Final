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
import { Portfolio, RequestRecord, Rule } from "../shared/models";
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
  async assess(body: { id: string; rule: string }, save = false) {
    if (
      !/^U[ABC]-\d{4}-\d{3,}$/.test(String(body?.id)) ||
      typeof body.id !== "string"
    )
      throw new BadRequestException("Matrícula inválida");
    const p = await this.repo.read(),
      rule = p.rules.find((r) => r.id === body.rule);
    if (!rule) throw new NotFoundException("Beneficio inexistente");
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
  async configure(id: string, body: Rule & { version: number }) {
    const p = await this.repo.read(),
      rule = p.rules.find((r) => r.id === id);
    if (!rule) throw new NotFoundException("Beneficio inexistente");
    if (body?.version !== p.version)
      throw new ConflictException("Actualizá los requisitos antes de guardar.");
    if (
      !valid(body.minimum, 0, 100) ||
      !valid(body.percent, 1, 100) ||
      (id === "academica" && !valid(body.semester, 1, 30))
    )
      throw new BadRequestException("Revisá los valores de la regla.");
    rule.minimum = body.minimum;
    rule.percent = body.percent;
    if (id === "academica") rule.semester = body.semester;
    await this.repo.commit(p);
    return rule;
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
  @Get("students") list() {
    return this.service.gateway.list();
  }
  @Post("evaluate") evaluate(@Body() body: { id: string; rule: string }) {
    return this.service.assess(body);
  }
  @Post("requests") submit(@Body() body: { id: string; rule: string }) {
    return this.service.assess(body, true);
  }
  @Patch("requests/:id") resolve(
    @Param("id") id: string,
    @Body() body: { state: string; note: string },
  ) {
    return this.service.resolve(id, body);
  }
  @Patch("rules/:id") configure(
    @Param("id") id: string,
    @Body() body: Rule & { version: number },
  ) {
    return this.service.configure(id, body);
  }
}
