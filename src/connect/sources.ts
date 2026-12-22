import { Controller, Get, Param, Query } from "@nestjs/common";
const careers = [
  "Ingeniería de Sistemas",
  "Administración",
  "Ingeniería Industrial",
  "Derecho",
  "Arquitectura",
  "Contaduría",
  "Medicina",
  "Marketing",
];
const people = [
  "Carlos Pérez",
  "Ana Rojas",
  "Lucía Flores",
  "Gabriel Paz",
  "Daniela Suárez",
  "Andrés Peña",
  "Camila Vargas",
  "Luis Durán",
  "Paola Méndez",
  "Mateo Ortiz",
  "Valeria Ríos",
  "Diego Castro",
  "Sofía Ruiz",
  "Javier Molina",
  "María Santos",
  "Nicolás Prado",
  "Elena Vega",
  "José Salas",
  "Andrea León",
  "Bruno Díaz",
  "Clara Chávez",
  "David Romero",
  "Natalia Ávila",
  "Martín Gutiérrez",
  "Alma Lara",
  "Rodrigo Ortiz",
  "Sara Muñoz",
  "Mario Hurtado",
  "Laura Ortiz",
  "Pablo Marín",
  "Adriana Gil",
  "Simón Vaca",
  "Emilia Rocha",
  "Felipe Sosa",
];
const pad = (n: number) => String(n).padStart(3, "0");
// Tres contratos deliberadamente diferentes y datos íntegramente ficticios.
function fixtures(u: number) {
  return Array.from({ length: 12 }, (_, i) => {
    const n = i === 0 ? 1 : 2 + (i - 1) * 3 + u;
    const [first, last] = people[n - 1].split(" ");
    const id = "U" + "ABC"[u] + "-2026-" + pad(i + 1),
      doc = "DEMO-" + pad(n);
    const program = careers[(i * 3 + u) % 8],
      semester = i === 0 ? [7, 3, 4][u] : 1 + ((i * 3 + u) % 9);
    const grade = i === 0 ? [85, 85, 92][u] : 64 + ((i * 7 + u * 4) % 36);
    const state = i === 10 ? 1 : i === 11 ? 2 : 0;
    if (u === 0)
      return {
        matricula: id,
        nombres: first,
        apellidos: last,
        documento: doc,
        carrera: program,
        semestre: semester,
        promedio: grade,
        estado: ["ACTIVO", "INACTIVO", "GRADUADO"][state],
      };
    if (u === 1)
      return {
        registration: id,
        first_name: first,
        last_name: last,
        identity: doc,
        program,
        level: semester,
        grade: grade / 5,
        status: ["enrolled", "inactive", "graduated"][state],
      };
    return {
      registro: id,
      nombre: first,
      apellido: last,
      identificacion: doc,
      programa: program,
      periodo: semester,
      nota: grade / 10,
      situacion: ["A", "I", "G"][state],
    };
  });
}
const a = fixtures(0),
  b = fixtures(1),
  c = fixtures(2);
@Controller("api/students")
export class AController {
  @Get() all() {
    return a;
  }
  @Get(":id") one(@Param("id") id: string) {
    return a.filter((s) => s.matricula === id);
  }
}
@Controller("api/identity")
export class BController {
  @Get() all() {
    return b;
  }
  @Get(":doc") find(@Param("doc") doc: string) {
    return b.filter((s) => s.identity === doc);
  }
}
@Controller("api/alumnos")
export class CController {
  @Get() all(@Query("documento") doc?: string) {
    return doc ? c.filter((s) => s.identificacion === doc) : c;
  }
}
