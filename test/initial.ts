// Modelo de referencia para comparar los resultados de las reglas iniciales.
// Solo se usa en pruebas. No participa en la aplicación.
import type { Student } from "../src/shared/models";
export function initial(s: Student, type: string) {
  if (s.status !== "Activo") return false;
  if (type === "excelencia") return s.average >= 90;
  if (type === "academica") return s.average >= 85 && s.semester >= 3;
  if (type === "descuento") return s.average >= 75;
  throw Error("Sin regla");
}
