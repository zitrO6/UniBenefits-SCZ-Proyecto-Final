const assert = require("node:assert/strict");
async function demo() {
  const get = async (port, path, body) => {
    const r = await fetch(
      "http://127.0.0.1:" + port + "/api/" + path,
      body
        ? {
            method: "POST",
            body: JSON.stringify(body),
            headers: { "Content-Type": "application/json" },
          }
        : {},
    );
    if (!r.ok) throw Error("HTTP " + r.status);
    return r.json();
  };
  const students = await get(3102, "academic-records/document/DEMO-001");
  assert.deepEqual(
    students.map((s) => s.average),
    [85, 85, 92],
  );
  const results = [];
  for (const s of students) {
    const r = await get(3105, "evaluate", { id: s.id, rule: "excelencia" });
    assert.equal(r.eligible, !r.rule.paused && s.average >= r.rule.minimum);
    results.push({
      Matrícula: s.id,
      Universidad: s.university,
      Promedio: s.average,
      Mínimo: r.rule.minimum,
      Cumple: r.eligible ? "Sí" : "No",
    });
  }
  console.table(results);
  console.log("Integración verificada. Sin cambios en el historial.");
}
demo().catch((e) => {
  console.error("Revisá que npm start siga activo.", e.message);
  process.exitCode = 1;
});
