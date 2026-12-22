import React, { useState } from "react";
import { Check, UserRoundPlus } from "lucide-react";
import type { Student, StudentInput } from "../src/shared/models";
const scales = [100, 20, 10];
const schools = ["Universidad A", "Universidad B", "Universidad C"];
export function Registration({
  current,
  all,
  busy,
  save,
}: {
  current?: Student;
  all: Student[];
  busy: boolean;
  save: (input: StudentInput) => void;
}) {
  const [doc, setDoc] = useState(current?.doc ?? ""),
    [name, setName] = useState(current?.name ?? ""),
    [school, setSchool] = useState(current?.university ?? schools[0]),
    [career, setCareer] = useState(current?.career ?? ""),
    [semester, setSemester] = useState(String(current?.semester ?? 1)),
    [status, setStatus] = useState<Student["status"]>(
      current?.status ?? "Activo",
    ),
    [scale, setScale] = useState(100),
    [grade, setGrade] = useState(current ? String(current.average) : "");
  const peers = all.filter(
    (s) => s.doc === doc.toUpperCase().trim() && s.id !== current?.id,
  );
  const duplicate = peers.find(
    (s) =>
      s.university === school &&
      s.career.localeCompare(career.trim(), "es", { sensitivity: "base" }) ===
        0,
  );
  const match = peers[0];
  const avg = Math.round((Number(grade) * 10000) / scale) / 100;
  const ok = grade !== "" && Number(grade) >= 0 && Number(grade) <= scale;
  const native = scales[schools.indexOf(school)];
  return (
    <form
      className="enrol"
      onSubmit={(e) => {
        e.preventDefault();
        if (!ok || duplicate) return;
        save({
          name: match?.name ?? name,
          doc,
          university: school,
          career,
          semester: Number(semester),
          status,
          average: avg,
          revision: current?.revision,
        });
      }}
    >
      <div className="formintro">
        {current
          ? "Matrícula " +
            current.id +
            " · Los cambios se aplicarán a evaluaciones futuras."
          : "Se asignará una matrícula automáticamente. Usá datos ficticios para la demostración."}
      </div>
      <div className="entrygrid">
        <label>
          Documento
          <input
            autoFocus
            required
            maxLength={24}
            pattern="[A-Za-z0-9][A-Za-z0-9\-]{2,23}"
            title="3 a 24 letras, números o guiones"
            placeholder="Ej. SCZ-2401"
            value={doc}
            onChange={(e) => setDoc(e.target.value.toUpperCase())}
          />
        </label>
        <label>
          Nombre y apellidos
          <input
            required
            minLength={2}
            maxLength={90}
            placeholder="Nombre completo"
            value={match?.name ?? name}
            readOnly={!!match}
            onChange={(e) => setName(e.target.value)}
          />
        </label>
      </div>
      {match && (
        <small className="linked">
          Documento registrado. Se vinculará la nueva matrícula al mismo
          estudiante.
        </small>
      )}
      <div className="entrygrid">
        <label>
          Universidad
          <select
            disabled={!!current}
            value={school}
            onChange={(e) => {
              setSchool(e.target.value);
              setGrade("");
              setScale(100);
            }}
          >
            {schools.map((u) => (
              <option key={u}>{u}</option>
            ))}
          </select>
        </label>
        <label>
          Carrera
          <input
            required
            minLength={2}
            maxLength={80}
            placeholder="Seleccioná o escribí una carrera"
            list="careers"
            value={career}
            onChange={(e) => setCareer(e.target.value)}
          />
          <datalist id="careers">
            {[...new Set(all.map((x) => x.career))].sort().map((n) => (
              <option key={n} value={n} />
            ))}
          </datalist>
        </label>
        <label>
          Semestre
          <input
            type="number"
            required
            value={semester}
            onChange={(e) => setSemester(e.target.value)}
            min="1"
            max="30"
          />
        </label>
        <label>
          Estado académico
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value as Student["status"])}
          >
            {["Activo", "Inactivo", "Graduado"].map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </label>
      </div>
      <div className="gradebox">
        <div className="entrygrid">
          <label>
            Promedio
            <input
              type="number"
              step="0.01"
              min={0}
              max={scale}
              required
              placeholder={"0 a " + scale}
              value={grade}
              onChange={(e) => setGrade(e.target.value)}
            />
          </label>
          <label>
            Escala de notas
            <select
              disabled={native === 100}
              value={scale}
              onChange={(e) => {
                setScale(Number(e.target.value));
                setGrade("");
              }}
            >
              <option value={100}>Sobre 100</option>
              {native !== 100 && (
                <option value={native}>
                  Sobre {native} · {school}
                </option>
              )}
            </select>
          </label>
        </div>
        <div className="pair">
          <small>Promedio unificado</small>
          <b>{ok ? avg : "—"} / 100</b>
        </div>
      </div>
      {duplicate && (
        <p role="alert" className="alert">
          Ya existe la matrícula {duplicate.id} para esta carrera y universidad.
        </p>
      )}
      <button disabled={busy || !!duplicate} className="primary">
        {current ? <Check /> : <UserRoundPlus />}
        {current ? "Guardar cambios" : "Registrar estudiante"}
      </button>
    </form>
  );
}
