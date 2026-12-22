import {
  BadRequestException,
  ConflictException,
  NotFoundException,
} from "@nestjs/common";
import { Catalog, Student, StudentInput } from "../shared/models";

function text(value: unknown, max: number) {
  if (
    typeof value !== "string" ||
    value.length > max ||
    /[\x00-\x1f]/.test(value)
  )
    throw new BadRequestException("Revisá los datos del estudiante.");
  return value.trim().replace(/\s+/g, " ");
}
const fold = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toUpperCase();
export function registration(
  c: Catalog,
  b: StudentInput,
  id?: string,
): Student {
  if (!b || typeof b !== "object")
    throw new BadRequestException("Faltan los datos de la matrícula.");
  const prev = c.students.find((s) => s.id === id);
  if (id !== undefined && !prev?.local)
    throw new NotFoundException(
      "Solo se pueden editar las matrículas propias.",
    );
  if (prev && prev.revision !== b.revision)
    throw new ConflictException(
      "Otra sesión editó esta matrícula. Actualizá la ficha.",
    );
  const doc = text(b.doc, 24).toUpperCase(),
    name = text(b.name, 90),
    career = text(b.career, 80),
    university = text(b.university, 24);
  if (!/^[A-Z0-9][A-Z0-9-]{2,23}$/.test(doc))
    throw new BadRequestException(
      "Documento inválido. Usá de 3 a 24 letras, números o guiones.",
    );
  if (
    !/^[\p{L}][\p{L}\p{M} .’'-]{1,89}$/u.test(name) ||
    !/^\p{L}.{1,79}$/u.test(career)
  )
    throw new BadRequestException("Revisá el nombre y la carrera.");
  if (
    !/^Universidad [ABC]$/.test(university) ||
    !Number.isInteger(b.semester) ||
    b.semester < 1 ||
    b.semester > 30 ||
    !["Activo", "Graduado", "Inactivo"].includes(b.status) ||
    !Number.isFinite(b.average) ||
    b.average < 0 ||
    b.average > 100
  )
    throw new BadRequestException(
      "Universidad, semestre, promedio o estado inválido.",
    );
  if (prev && prev.university !== university)
    throw new BadRequestException(
      "Para otra universidad agregá una nueva matrícula.",
    );
  const peers = c.students.filter((s) => s.doc === doc && s.id !== id);
  if (peers.some((s) => fold(s.name) !== fold(name)))
    throw new ConflictException("El documento ya está asociado a otro nombre.");
  if (
    peers.some(
      (s) => s.university === university && fold(s.career) === fold(career),
    )
  )
    throw new ConflictException(
      "Ya existe una matrícula para ese documento, carrera y universidad.",
    );
  const prefix =
    "U" + university.slice(-1) + "-" + new Date().getFullYear() + "-";
  let serial = 1001;
  const taken = new Set(c.students.map((s) => s.id));
  while (taken.has(prefix + serial)) serial++;
  return {
    local: true,
    id: prev?.id ?? prefix + serial,
    revision: (prev?.revision ?? 0) + 1,
    name,
    doc,
    career,
    university,
    status: b.status,
    semester: b.semester,
    average: Math.round(b.average * 100) / 100,
  };
}
