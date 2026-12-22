import { Rule, Student, Result, kindOf } from "../shared/models";
export const defaults: Rule[] = [
  {
    id: "excelencia",
    name: "Beca de excelencia",
    minimum: 90,
    semester: 1,
    percent: 50,
  },
  {
    id: "academica",
    name: "Beca académica",
    minimum: 85,
    semester: 3,
    percent: 30,
  },
  {
    id: "descuento",
    name: "Descuento estudiantil",
    minimum: 75,
    semester: 1,
    percent: 15,
  },
];
export interface Strategy {
  check(student: Student, rule: Rule): string[];
}
class Merit implements Strategy {
  check(s: Student, r: Rule) {
    return s.average < r.minimum
      ? ["El promedio mínimo es " + r.minimum + "."]
      : [];
  }
}
class Progression implements Strategy {
  check(s: Student, r: Rule) {
    const reasons = new Merit().check(s, r);
    if (s.semester < r.semester)
      reasons.push("Se requiere el semestre " + r.semester + " o superior.");
    return reasons;
  }
}
const strategies: Record<Rule["id"], Strategy> = {
  excelencia: new Merit(),
  academica: new Progression(),
  descuento: new Merit(),
};
export function evaluate(student: Student, rule: Rule): Result {
  const reasons = strategies[kindOf(rule)].check(student, rule);
  if (rule.paused) reasons.unshift("Beneficio pausado.");
  if (student.status !== "Activo")
    reasons.unshift("Se requiere una matrícula activa.");
  return { student, rule, reasons, eligible: !reasons.length };
}
