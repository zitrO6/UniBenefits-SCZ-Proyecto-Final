import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { launch } from "../src/main";
import { AcademicRepository, CatalogService } from "../src/connect/catalog";
import { database } from "../src/shared/store";
import { AdapterC } from "../src/connect/adapters";
import { evaluate, defaults } from "../src/benefits/strategies";
import { Student } from "../src/shared/models";
const student: Student = {
  id: "UA-2026-001",
  name: "Prueba Uno",
  doc: "X",
  average: 85,
  university: "Universidad A",
  career: "Sistemas",
  status: "Activo",
  semester: 3,
};
test("Umbral inclusivo y cambio de estrategia", () => {
  assert.equal(evaluate(student, defaults[1]).eligible, true);
  assert.equal(evaluate(student, defaults[0]).eligible, false);
  assert.equal(
    evaluate({ ...student, semester: 2 }, defaults[1]).eligible,
    false,
  );
  assert.equal(
    evaluate({ ...student, average: 74 }, defaults[2]).eligible,
    false,
  );
});
test("Una matrícula inactiva con promedio alto queda fuera", () =>
  assert.equal(
    evaluate({ ...student, average: 99, status: "Inactivo" }, defaults[0])
      .eligible,
    false,
  ));
test("C rechaza notas superiores a 10", () =>
  assert.throws(
    () =>
      new AdapterC("").convert({
        registro: "UC-001",
        identificacion: "D",
        nombre: "a",
        apellido: "b",
        programa: "x",
        periodo: 2,
        nota: 11,
        situacion: "A",
      }),
    /rango/,
  ));
test("Una fuente caída conserva la última copia completa y detecta escrituras obsoletas", async () => {
  const dir = mkdtempSync(join(tmpdir(), "scz-")),
    db = await database(undefined, dir);
  try {
    const repo = new AcademicRepository(db);
    await repo.replace([student]);
    const service = new CatalogService(
      [
        {
          code: "A",
          list: async () => {
            throw Error();
          },
        },
      ],
      repo,
    );
    await assert.rejects(service.sync(), /No se pudo/);
    assert.deepEqual((await service.list()).students, [student]);
    await assert.rejects(db.save("catalog", {}, 0), /otro cambio/);
  } finally {
    await db.close();
    rmSync(dir, { recursive: true });
  }
});
test("Cinco servicios HTTP y persistencia", async (t) => {
  const dir = mkdtempSync(join(tmpdir(), "scz-"));
  let stop = await launch(4200, dir);
  const call = async (
    n: number,
    path: string,
    method = "GET",
    body?: unknown,
    status = method === "POST" ? 201 : 200,
  ) => {
    const r = await fetch("http://127.0.0.1:" + (4200 + n) + "/api/" + path, {
      method,
      body: body ? JSON.stringify(body) : undefined,
      headers: { connection: "close", "Content-Type": "application/json" },
    });
    const json = await r.json();
    assert.equal(r.status, status, JSON.stringify(json).slice(0, 100));
    return json;
  };
  const entry = { id: "UC-2026-001", rule: "excelencia" };
  try {
    await t.test(
      "Normalización A, B, C y aislamiento por matrícula",
      async () => {
        const rows = await call(2, "academic-records/document/DEMO-001");
        assert.deepEqual(
          rows.map((s: Student) => s.average),
          [85, 85, 92],
        );
        assert.equal((await call(3, "identity/DEMO-001"))[0].grade, 17);
        assert.equal(
          (await call(4, "alumnos?documento=DEMO-001"))[0].nota,
          9.2,
        );
        assert.equal((await call(2, "sync", "POST")).students.length, 36);
      },
    );
    await t.test("Filtros combinados sin tildes y búsqueda vacía", async () => {
      assert.equal(
        (
          await call(
            2,
            "students?q=perez&university=Universidad%20B&status=Activo&min=85&career=Administraci%C3%B3n",
          )
        ).students.length,
        1,
      );
      assert.deepEqual((await call(2, "students?q=ZZZZ")).students, []);
      await call(2, "students?min=101", "GET", undefined, 400);
    });
    await t.test(
      "No se aceptan matrículas desconocidas ni promedios manipulados",
      async () => {
        await call(5, "evaluate", "POST", { ...entry, id: "UC-2026-999" }, 404);
        await call(
          5,
          "requests",
          "POST",
          { ...entry, id: student.id, average: 100 },
          400,
        );
        assert.equal((await call(5, "evaluate", "POST", entry)).eligible, true);
      },
    );
    const r = await call(5, "requests", "POST", entry);
    await t.test("Se evitan duplicados y decisiones sin motivo", async () => {
      await call(5, "requests", "POST", entry, 409);
      await call(
        5,
        "requests/" + r.id,
        "PATCH",
        { state: "Aprobada", note: "" },
        400,
      );
    });
    await t.test("Cambio de regla sin alterar el historial", async () => {
      await call(5, "rules/excelencia", "PATCH", {
        version: 1,
        minimum: 95,
        percent: 45,
      });
      assert.equal((await call(5, "evaluate", "POST", entry)).eligible, false);
      assert.equal((await call(5, "portfolio")).requests[0].rule.minimum, 90);
      await call(
        5,
        "rules/excelencia",
        "PATCH",
        { version: 1, minimum: 90, percent: 30 },
        409,
      );
    });
    await t.test("Aprobación y cierre irreversible desde la API", async () => {
      await call(5, "requests/" + r.id, "PATCH", {
        state: "Aprobada",
        note: "Control manual",
      });
      await call(
        5,
        "requests/" + r.id,
        "PATCH",
        { state: "Rechazada", note: "Segundo intento" },
        409,
      );
    });
    await t.test("Tras un rechazo se admite otra solicitud", async () => {
      const b = { id: student.id, rule: "academica" },
        x = await call(5, "requests", "POST", b);
      await call(5, "requests/" + x.id, "PATCH", {
        state: "Rechazada",
        note: "Falta respaldo",
      });
      await call(5, "requests", "POST", b);
    });
    await t.test(
      "Persistencia después de reiniciar todos los servicios",
      async () => {
        await stop();
        stop = await launch(4200, dir);
        const p = await call(5, "portfolio");
        assert.equal(p.requests.length, 3);
        assert.equal(p.requests[2].state, "Aprobada");
        assert.equal(p.rules[0].minimum, 95);
      },
    );
    await t.test(
      "Crear beneficio y comprobar requisitos de avance",
      async () => {
        const { version } = await call(5, "portfolio");
        const body = {
          name: "Beca de permanencia",
          kind: "academica",
          semester: 5,
          percent: 24,
          minimum: 75,
          version,
        };
        await call(
          5,
          "rules",
          "POST",
          { ...body, name: "Beca académica" },
          409,
        );
        await call(5, "rules", "POST", { ...body, percent: 140 }, 400);
        const x = await call(5, "rules", "POST", body);
        assert.equal(
          (await call(5, "evaluate", "POST", { id: entry.id, rule: x.id }))
            .eligible,
          false,
        );
        assert.equal(
          (await call(5, "evaluate", "POST", { id: student.id, rule: x.id }))
            .eligible,
          true,
        );
      },
    );
    await t.test(
      "Pausa bloquea el alta sin alterar la decisión pendiente y admite reactivación",
      async () => {
        const p = await call(5, "portfolio"),
          rule = p.rules.at(-1),
          body = { id: student.id, rule: rule.id };
        const req = await call(5, "requests", "POST", body);
        await call(5, "rules/" + rule.id, "PATCH", {
          ...rule,
          version: p.version + 1,
          paused: true,
        });
        assert.equal((await call(5, "evaluate", "POST", body)).eligible, false);
        await call(5, "requests/" + req.id, "PATCH", {
          state: "Rechazada",
          note: "Prueba de pausa",
        });
        await call(5, "requests", "POST", body, 400);
        await call(5, "rules/" + rule.id, "PATCH", {
          ...rule,
          version: p.version + 3,
          paused: false,
        });
        await call(5, "requests", "POST", { ...body, version: p.version }, 409);
        const r = await call(5, "requests", "POST", {
          ...body,
          version: p.version + 4,
        });
        assert.equal(r.rule.name, rule.name);
      },
    );
    const input = {
      name: "Ana Solís",
      doc: "SCZ-678",
      career: "Arquitectura",
      university: "Universidad B",
      semester: 6,
      average: 96,
      status: "Activo",
    };
    await t.test(
      "Alta, validación y protección del catálogo de ejemplo",
      async () => {
        const r = await call(5, "students", "POST", input);
        assert.equal(r.local, true);
        assert.match(r.id, /^UB-/);
        await call(5, "students", "POST", input, 409);
        await call(5, "students", "POST", { ...input, average: 102 }, 400);
        await call(2, "students/UC-2026-001", "PATCH", input, 404);
      },
    );
    await t.test(
      "Cambios de promedio, historial, sincronización y reinicio",
      async () => {
        const r = (await call(2, "students")).students.find(
          (s: Student) => s.doc === input.doc,
        );
        const req = await call(5, "requests", "POST", {
          id: r.id,
          rule: "excelencia",
        });
        await call(5, "students/" + r.id, "PATCH", { ...r, average: 70 });
        await call(5, "students/" + r.id, "PATCH", r, 409);
        await call(2, "sync", "POST");
        await stop();
        stop = await launch(4200, dir);
        assert.equal(
          (await call(5, "students")).students.find(
            (s: Student) => s.id === r.id,
          ).average,
          70,
        );
        assert.equal(
          (await call(5, "portfolio")).requests.find(
            (x: { id: string }) => x.id === req.id,
          ).student.average,
          96,
        );
      },
    );
  } finally {
    await stop();
    rmSync(dir, { recursive: true });
  }
});
import { initial } from "./initial";
test("Equivalencia de la referencia y Strategy en 144 combinaciones", () => {
  let count = 0;
  for (const status of ["Activo", "Inactivo", "Graduado"] as const)
    for (const semester of [2, 3])
      for (const average of [0, 74, 75, 84, 85, 89, 90, 100])
        for (const r of defaults) {
          const s = { ...student, average, semester, status };
          assert.equal(evaluate(s, r).eligible, initial(s, r.id));
          count++;
        }
  assert.equal(count, 144);
});
