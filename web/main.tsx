import React, { useState, useEffect, useRef } from "react";
import { createRoot } from "react-dom/client";
import {
  GraduationCap,
  Users,
  ArrowUpRight,
  ChevronRight,
  Search,
  FileText,
  Settings2,
  Award,
  BookOpen,
  Percent,
  CheckCircle2,
  RefreshCw,
  ArrowRight,
  X,
  Plus,
  Clock3,
  ClipboardCheck,
  Download,
  Landmark,
  SlidersHorizontal,
  Layers,
  Menu,
  ArrowLeft,
} from "lucide-react";
import type {
  Catalog,
  Portfolio,
  Student,
  Rule,
  RequestRecord,
  Result,
} from "../src/shared/models";
import "./style.css";
import "./studio.css";
import "./academy.css";
import { Campus } from "./campus";
import { Registration } from "./registration";
import { UserRoundPlus, Pencil as EditStudent } from "lucide-react";
import { kindOf } from "../src/shared/models";
import { evaluate } from "../src/benefits/strategies";
import {
  LayoutDashboard,
  Calculator,
  ChartColumn,
  Printer,
  Pencil,
  Pause,
  Play,
  Check,
  ChevronDown,
  ArrowUpDown,
  CalendarDays,
  History,
  Filter,
  ChevronsUpDown,
  ArrowUpRight as External,
  SquarePen,
  FileCheck2,
  TrendingUp,
} from "lucide-react";

const isCentral = location.port.endsWith("2");
const other =
  "http://127.0.0.1:" + (Number(location.port) + (isCentral ? 3 : -3));
const iconMap = { excelencia: Award, academica: BookOpen, descuento: Percent };
const normalize = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
const date = (s: string) =>
  new Date(s).toLocaleString("es-BO", {
    dateStyle: "short",
    timeStyle: "short",
  });
async function api<T>(url: string, method = "GET", body?: unknown): Promise<T> {
  const response = await fetch("/api/" + url, {
    method,
    headers: body ? { "Content-Type": "application/json" } : undefined,
    body: body ? JSON.stringify(body) : undefined,
    signal: AbortSignal.timeout(10000),
  });
  const data = await response.json();
  if (!response.ok)
    throw Error(data.message || "No se pudo completar la acción");
  return data;
}
const info = (r: Rule) =>
  "Promedio ≥ " +
  r.minimum +
  (kindOf(r) === "academica" ? " · Desde semestre " + r.semester : "") +
  " · Matrícula activa";
function Tag({ text }: { text: string }) {
  return (
    <span
      className={
        "tag " +
        (text === "Cumple" || text === "Activo" || text === "Aprobada"
          ? "green"
          : text === "En revisión"
            ? "orange"
            : text === "Rechazada" || text === "No cumple"
              ? "red"
              : "gray")
      }
    >
      {text}
    </span>
  );
}
function Identity({ s }: { s: Student }) {
  return (
    <div className="identity">
      <span className={"avatar " + s.id[1]}>
        {s.name
          .split(" ")
          .map((n) => n[0])
          .join("")}
      </span>
      <div>
        <b>{s.name}</b>
        <small>
          {s.doc} · {s.id}
        </small>
      </div>
    </div>
  );
}
function Profile({ s }: { s: Student }) {
  return (
    <div className="profile">
      <Identity s={s} />
      <p>
        {s.university} · {s.career}
      </p>
      <div className="pair">
        <strong>{s.average}/100</strong>
        <span>Semestre {s.semester}</span>
        <Tag text={s.status} />
      </div>
    </div>
  );
}
function RuleIcon({ r }: { r: Rule }) {
  const Icon = iconMap[kindOf(r)];
  return (
    <span className={"tile " + kindOf(r)}>
      <Icon size={24} />
    </span>
  );
}
function Modal({
  title,
  close,
  children,
}: {
  title: string;
  close: () => void;
  children: React.ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    ref.current?.showModal();
  }, []);
  return (
    <dialog
      aria-label={title}
      ref={ref}
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
    >
      <div className="pair">
        <h2>{title}</h2>
        <button className="plain" aria-label="Cerrar" onClick={close}>
          <X />
        </button>
      </div>
      {children}
    </dialog>
  );
}
function csv(rows: Student[]) {
  const cells = [
    [
      "Matrícula",
      "Documento",
      "Nombre",
      "Universidad",
      "Carrera",
      "Semestre",
      "Promedio",
      "Estado",
    ],
    ...rows.map((s) => [
      s.id,
      s.doc,
      s.name,
      s.university,
      s.career,
      s.semester,
      s.average,
      s.status,
    ]),
  ];
  download(cells, "matriculas");
}
function download(cells: (string | number)[][], file: string) {
  const content = cells
    .map((row) =>
      row
        .map(
          (v) =>
            '"' +
            String(v)
              .replace(/^[=+@\-\t\r]/, (x) => "'" + x)
              .replaceAll('"', '""') +
            '"',
        )
        .join(";"),
    )
    .join("\r\n");
  const a = document.createElement("a");
  a.href = URL.createObjectURL(
    new Blob(["\uFEFF" + content], { type: "text/csv;charset=utf-8" }),
  );
  a.download = file + ".csv";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
function Directory({
  initial = "",
  students,
  open,
}: {
  initial?: string;
  students: Student[];
  open: (s: Student) => void;
}) {
  const [origin, setOrigin] = useState("Todas"),
    [expanded, expand] = useState(false);
  const own = students.filter((s) => s.local).length;
  const [order, sort] = useState("default");
  const [q, search] = useState(initial),
    [filters, set] = useState<Record<string, string>>({}),
    [page, go] = useState(0);
  const rows = students.filter(
    (s) =>
      (origin === "Todas" ||
        (origin === "Mis registros" ? s.local : !s.local)) &&
      normalize(s.name + " " + s.id + " " + s.doc).includes(
        normalize(q.trim()),
      ) &&
      Object.entries(filters).every(
        ([k, v]) =>
          !v ||
          (k === "min" ? s.average >= Number(v) : s[k as keyof Student] === v),
      ),
  );
  if (order !== "default")
    rows.sort((a, b) =>
      order === "high"
        ? b.average - a.average
        : order === "low"
          ? a.average - b.average
          : a.name.localeCompare(b.name, "es"),
    );
  const update = (k: string, v: string) => {
    go(0);
    set({ ...filters, [k]: v });
  };
  const current = Math.min(page, Math.max(0, Math.ceil(rows.length / 8) - 1));
  return (
    <section className={"panel roster" + (expanded ? " expanded" : "")}>
      <div className="pair">
        <div className="origins">
          {["Todas", "Mis registros", "Ejemplos"].map((label, i) => (
            <button
              key={label}
              aria-pressed={origin === label}
              onClick={() => {
                setOrigin(label);
                go(0);
              }}
            >
              {label}
              <span>{[students.length, own, students.length - own][i]}</span>
            </button>
          ))}
        </div>
        <button
          className="plain"
          disabled={!rows.length}
          onClick={() => csv(rows)}
        >
          <Download />
          Exportar CSV
        </button>
      </div>
      <div className="tools">
        <label className="search">
          <Search />
          <input
            type="search"
            aria-label="Buscar estudiante"
            value={q}
            onChange={(e) => {
              go(0);
              search(e.target.value);
            }}
            placeholder="Buscar por nombre, documento o matrícula"
          />
        </label>
        <button aria-expanded={expanded} onClick={() => expand(!expanded)}>
          <SlidersHorizontal />
          Filtros
          {Object.values(filters).some(Boolean) || order !== "default"
            ? " •"
            : ""}
        </button>
      </div>
      <div className="filters">
        {(
          [
            ["university", "Universidad"],
            ["career", "Carrera"],
            ["status", "Estado"],
          ] as const
        ).map(([key, label]) => (
          <select
            key={key}
            value={filters[key] || ""}
            aria-label={label}
            onChange={(e) => update(key, e.target.value)}
          >
            <option value="">{label}</option>
            {[...new Set(students.map((s) => s[key]))].sort().map((v) => (
              <option key={v}>{v}</option>
            ))}
          </select>
        ))}
        <input
          type="number"
          aria-label="Promedio mínimo"
          min={0}
          max={100}
          placeholder="Prom. mínimo"
          value={filters.min || ""}
          onChange={(e) => update("min", e.target.value)}
        />
        <select
          aria-label="Orden"
          value={order}
          onChange={(e) => {
            sort(e.target.value);
            go(0);
          }}
        >
          <option value="default">Orden original</option>
          <option value="name">Nombre A–Z</option>
          <option value="high">Mayor promedio</option>
          <option value="low">Menor promedio</option>
        </select>
        <button
          className="plain"
          onClick={() => {
            sort("default");
            go(0);
            set({});
            search("");
          }}
        >
          Limpiar
        </button>
      </div>
      <div className="scroll">
        <table className="list directory">
          <thead>
            <tr>
              {[
                "Estudiante",
                "Universidad",
                "Carrera",
                "Promedio",
                "Estado",
                "",
              ].map((x) => (
                <th key={x}>{x}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.slice(current * 8, current * 8 + 8).map((s) => (
              <tr key={s.id} onClick={() => open(s)}>
                <td>
                  <Identity s={s} />
                </td>
                <td>
                  <i aria-hidden className={"seal " + s.id[1]}>
                    {s.id[1]}
                  </i>
                  {s.university}
                </td>
                <td>
                  {s.career}
                  <small>Semestre {s.semester}</small>
                </td>
                <td>
                  <div className="grade">
                    <b>{s.average}</b>
                    <span>
                      <i style={{ width: s.average + "%" }} />
                    </span>
                  </div>
                </td>
                <td>
                  <Tag text={s.status} />
                </td>
                <td>
                  <button className="plain" aria-label={"Ver " + s.id}>
                    <ChevronRight />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {!rows.length ? (
        <p>
          {origin === "Mis registros" && !own
            ? "Todavía no registraste estudiantes. Usá Añadir estudiante para crear la primera matrícula."
            : "No hay coincidencias. Probá con otros filtros."}
        </p>
      ) : (
        <div className="pair pages">
          <button disabled={!current} onClick={() => go(current - 1)}>
            Anterior
          </button>
          <small>
            Página {current + 1} de {Math.ceil(rows.length / 8)}
          </small>
          <button
            disabled={(current + 1) * 8 >= rows.length}
            onClick={() => go(current + 1)}
          >
            Siguiente
          </button>
        </div>
      )}
    </section>
  );
}
const money = (n: number) =>
  "Bs " +
  n.toLocaleString("es-BO", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
const schools = ["Universidad A", "Universidad B", "Universidad C"];
const states = ["En revisión", "Aprobada", "Rechazada"];
const names = {
  excelencia: "Mérito académico",
  academica: "Mérito y semestre",
  descuento: "Descuento por promedio",
};
const unique = (students: Student[]) =>
  new Set(students.map((s) => s.doc)).size;
const label = (r: Rule) => r.name + " · " + r.percent + "%";
function RuleForm({
  rule,
  students,
  busy,
  save,
}: {
  rule?: Rule;
  students: Student[];
  busy: boolean;
  save: (r: Rule) => void;
}) {
  const [draft, change] = useState<Rule>(
    rule ?? {
      id: "",
      name: "",
      kind: "excelencia",
      minimum: 80,
      percent: 25,
      semester: 1,
    },
  );
  const kind = kindOf(draft);
  const qualified = students.filter(
    (s) => evaluate(s, { ...draft, paused: false }).eligible,
  ).length;
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        save(draft);
      }}
    >
      <label>
        Nombre del beneficio
        <input
          required
          minLength={3}
          maxLength={55}
          placeholder="Ej. Beca de permanencia"
          value={draft.name}
          onChange={(e) => change({ ...draft, name: e.target.value })}
        />
      </label>
      <label>
        Criterio
        <select
          disabled={!!rule}
          value={kind}
          onChange={(e) =>
            change({ ...draft, kind: e.target.value as Rule["kind"] })
          }
        >
          {Object.entries(names).map(([key, n]) => (
            <option key={key} value={key}>
              {n}
            </option>
          ))}
        </select>
      </label>
      <div className="two">
        {(["minimum", "percent"] as const).map((k, i) => (
          <label key={k}>
            {i ? "Cobertura (%)" : "Promedio mínimo"}
            <input
              type="number"
              min={i}
              max={100}
              required
              defaultValue={draft[k]}
              onChange={(e) =>
                change({ ...draft, [k]: Number(e.target.value) })
              }
            />
          </label>
        ))}
      </div>
      {kind === "academica" && (
        <label>
          Semestre mínimo
          <input
            type="number"
            min="1"
            max="30"
            required
            value={draft.semester || ""}
            onChange={(e) =>
              change({ ...draft, semester: Number(e.target.value) })
            }
          />
        </label>
      )}
      <div className="impact">
        <b>Vista previa</b>
        <p>
          {qualified} de {students.length} matrículas cumplirían las
          condiciones.
        </p>
        <progress value={qualified} max={students.length || 1} />
        <small>
          Se requiere estado activo. Las solicitudes previas conservan su regla
          original.
        </small>
      </div>
      <button className="primary" disabled={busy}>
        {rule ? "Guardar cambios" : "Crear beneficio"}
      </button>
    </form>
  );
}
function Selector({
  students,
  pick,
  selectedId,
  placeholder = "Buscar por nombre, documento o matrícula",
}: {
  students: Student[];
  pick: (s: Student) => void;
  selectedId?: string;
  placeholder?: string;
}) {
  const [q, set] = useState("");
  const list = students.filter((s) =>
    normalize([s.name, s.doc, s.id, s.career, s.university].join(" ")).includes(
      normalize(q.trim()),
    ),
  );
  return (
    <>
      <label className="search">
        <Search />
        <input
          autoFocus
          placeholder={placeholder}
          type="search"
          value={q}
          onChange={(e) => set(e.target.value)}
        />
      </label>
      <small>{list.length} matrículas</small>
      <div className="choices">
        {list.map((s) => (
          <button
            key={s.id}
            aria-pressed={s.id === selectedId}
            onClick={() => pick(s)}
          >
            <Identity s={s} />
            <div className="right">
              {s.university}
              <small>
                {s.average}/100 · {s.status}
              </small>
            </div>
          </button>
        ))}
        {!list.length && <p>No encontramos esa matrícula.</p>}
      </div>
    </>
  );
}
function Receipt({ r }: { r: RequestRecord }) {
  return (
    <div className="receipt">
      <div className="pair">
        <b>UniBenefits SCZ</b>
        <Tag text={r.state} />
      </div>
      <small>
        Folio {r.id.slice(0, 8).toUpperCase()} · Simulación académica
      </small>
      <Profile s={r.student} />
      <h3>{label(r.rule)}</h3>
      <p>{info(r.rule)}</p>
      <div className="event">
        <Clock3 />
        <div>
          <b>Solicitud registrada</b>
          <small>{date(r.created)}</small>
        </div>
      </div>
      {r.closed && (
        <div className="event">
          <FileCheck2 />
          <div>
            <b>{r.state}</b>
            <small>{date(r.closed)}</small>
            <p>{r.note}</p>
          </div>
        </div>
      )}
    </div>
  );
}
function RequestList({
  items,
  open,
}: {
  items: RequestRecord[];
  open: (r: RequestRecord) => void;
}) {
  if (!items.length)
    return (
      <div className="empty">
        <ClipboardCheck size={32} />
        <b>Sin solicitudes para mostrar</b>
        <p>Las solicitudes registradas aparecerán aquí.</p>
      </div>
    );
  return (
    <div className="scroll">
      <table className="list requests">
        <thead>
          <tr>
            {["Estudiante", "Beneficio", "Registro", "Estado", ""].map((c) => (
              <th key={c}>{c}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {items.map((r) => (
            <tr key={r.id} onClick={() => open(r)}>
              <td>
                <Identity s={r.student} />
              </td>
              <td>
                {r.rule.name}
                <small>{r.rule.percent}% de cobertura</small>
              </td>
              <td>{date(r.created)}</td>
              <td>
                <Tag text={r.state} />
              </td>
              <td>
                <button className="plain" aria-label="Abrir solicitud">
                  <ChevronRight />
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
function Reports({
  students,
  rules,
  requests,
  open,
}: {
  students: Student[];
  rules: Rule[];
  requests: RequestRecord[];
  open: (r: RequestRecord) => void;
}) {
  const [uni, setUni] = useState(""),
    [benefit, setB] = useState(""),
    [from, setFrom] = useState(""),
    [to, setTo] = useState("");
  const data = requests.filter((r) => {
    const d = new Date(r.created).toLocaleDateString("sv-SE");
    return (
      (!uni || r.student.university === uni) &&
      (!benefit || r.rule.id === benefit) &&
      (!from || d >= from) &&
      (!to || d <= to)
    );
  });
  const apply = students.filter((s) => !uni || s.university === uni);
  const grouped = rules
    .filter((r) => !benefit || r.id === benefit)
    .map((r) => [
      r.name,
      apply.filter((s) => evaluate(s, r).eligible).length,
      ...states.map(
        (status) =>
          data.filter((t) => t.rule.id === r.id && t.state === status).length,
      ),
    ]);
  return (
    <section className="panel">
      <div className="pair">
        <h2>Actividad por beneficio</h2>
        <button
          onClick={() =>
            download(
              [["Beneficio", "Cumplen hoy", ...states], ...grouped],
              "resumen",
            )
          }
        >
          <Download />
          Exportar resumen
        </button>
      </div>
      <div className="filters report">
        <select
          aria-label="Universidad"
          value={uni}
          onChange={(e) => setUni(e.target.value)}
        >
          <option value="">Todas las universidades</option>
          {schools.map((n) => (
            <option key={n}>{n}</option>
          ))}
        </select>
        <select
          aria-label="Beneficio"
          value={benefit}
          onChange={(e) => setB(e.target.value)}
        >
          <option value="">Todos los beneficios</option>
          {rules.map((r) => (
            <option key={r.id} value={r.id}>
              {r.name}
            </option>
          ))}
        </select>
        <label>
          Desde
          <input
            type="date"
            value={from}
            max={to}
            onChange={(e) => setFrom(e.target.value)}
          />
        </label>
        <label>
          Hasta
          <input
            type="date"
            value={to}
            min={from}
            onChange={(e) => setTo(e.target.value)}
          />
        </label>
        <button
          className="plain"
          onClick={() => {
            setB("");
            setUni("");
            setFrom("");
            setTo("");
          }}
        >
          Limpiar
        </button>
      </div>
      {from && to && from > to && (
        <p className="alert">
          La fecha inicial debe ser anterior o igual a la final.
        </p>
      )}
      <div className="scroll">
        <table className="summary">
          <thead>
            <tr>
              {["Beneficio", "Cumplen hoy", ...states].map((t) => (
                <th key={t}>{t}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {grouped.map((g, i) => (
              <tr key={i}>
                {g.map((v, j) => (
                  <td key={j}>{v}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p>
        El período filtra las solicitudes por fecha de registro. La elegibilidad
        se calcula con las reglas activas de hoy.
      </p>
      <h3>Solicitudes del período · {data.length}</h3>
      <RequestList items={data} open={open} />
    </section>
  );
}
function App() {
  const [page, go] = useState(isCentral ? "Estudiantes" : "Resumen"),
    [menu, toggle] = useState(false);
  const [catalog, setCatalog] = useState<Catalog>(),
    [portfolio, setPortfolio] = useState<Portfolio>(),
    [error, fail] = useState(""),
    [message, notify] = useState(""),
    [busy, setBusy] = useState(false);
  const [dialog, show] = useState(""),
    [student, pick] = useState<Student>(),
    [rule, select] = useState<Rule>(),
    [record, view] = useState<RequestRecord>(),
    [note, write] = useState(""),
    [decision, decide] = useState("");
  const [scope, scopeTo] = useState(""),
    [filter, setFilter] = useState(""),
    [term, find] = useState(""),
    [state, limit] = useState(""),
    [amount, price] = useState("1200"),
    [reverse, sort] = useState(false);
  const students = catalog?.students ?? [],
    requests = portfolio?.requests ?? [],
    rules = portfolio?.rules ?? [],
    active = rules.filter((r) => !r.paused);
  const available = (s: Student) =>
    active.filter((r) => evaluate(s, r).eligible);
  const match = (s: Student, r: Rule) =>
    requests.find(
      (x) =>
        x.student.id === s.id && x.rule.id === r.id && x.state !== "Rechazada",
    );
  const pending = requests.filter((x) => x.state === "En revisión");
  const validAmount =
    Number(amount) > 0 &&
    Number(amount) <= 10000000 &&
    /^\d+(\.\d{1,2})?$/.test(amount);
  const base = Math.round(Number(amount) * 100);
  const amountField = (
    <label className="amount">
      Cuota de referencia (Bs)
      <input
        aria-label="Cuota en bolivianos"
        min="0.01"
        step="0.01"
        max="10000000"
        type="number"
        value={amount}
        onChange={(e) => price(e.target.value)}
      />
      {!validAmount && (
        <small className="red">
          Usá un importe positivo hasta 10 millones, con máximo dos decimales.
        </small>
      )}
    </label>
  );
  const nav = isCentral
    ? ([
        ["Estudiantes", Users],
        ["Fuentes", Landmark],
      ] as const)
    : ([
        ["Resumen", LayoutDashboard],
        ["Estudiantes", Users],
        ["Beneficios", Award],
        ["Solicitudes", FileText],
        ["Simulador", Calculator],
        ["Reportes", ChartColumn],
      ] as const);
  function close() {
    show("");
    pick(undefined);
    select(undefined);
    view(undefined);
    write("");
    decide("");
    fail("");
  }
  function navigate(next: string) {
    close();
    go(next);
    toggle(false);
    limit("");
    find("");
    setFilter("");
    notify("");
    window.scrollTo(0, 0);
  }
  function profile(s: Student) {
    close();
    pick(s);
    show("Ficha académica");
  }
  function details(r: RequestRecord) {
    close();
    view(r);
    show("Detalle de solicitud");
  }
  function start(s?: Student, r?: Rule) {
    close();
    pick(s);
    select(r);
    show("Nueva solicitud");
  }
  function editor(r?: Rule) {
    close();
    select(r);
    show(r ? "Editar beneficio" : "Nuevo beneficio");
  }
  async function load() {
    const [c, p] = await Promise.all([
      api<Catalog>("students"),
      isCentral ? undefined : api<Portfolio>("portfolio"),
    ]);
    setCatalog(c);
    setPortfolio(p);
    return c;
  }
  async function run(fn: () => Promise<unknown>) {
    if (busy) return;
    setBusy(true);
    fail("");
    notify("");
    try {
      await fn();
    } catch (e) {
      fail(e instanceof Error ? e.message : "No se pudo conectar");
    } finally {
      setBusy(false);
    }
  }
  useEffect(() => {
    document.title = isCentral ? "UniConnect SCZ" : "UniBenefits SCZ";
    void run(async () => {
      const c = await load();
      const id = new URLSearchParams(location.search).get("matricula");
      const s = c.students.find((x) => x.id === id);
      if (s && !isCentral) {
        profile(s);
        history.replaceState(null, "", location.pathname);
      }
    });
  }, []);
  useEffect(() => {
    if (!message) return;
    const id = setTimeout(() => notify(""), 4200);
    return () => clearTimeout(id);
  }, [message]);
  useEffect(() => {
    const keyboard = (e: KeyboardEvent) => {
      if (e.key === "Escape") toggle(false);
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k" && !dialog) {
        e.preventDefault();
        show("Buscar estudiante");
      }
    };
    window.addEventListener("keydown", keyboard);
    return () => window.removeEventListener("keydown", keyboard);
  }, [dialog]);
  const alert = error && (
    <div className="alert" role="alert">
      {error}
    </div>
  );
  function changeRule(r: Rule) {
    void run(async () => {
      await api(r.id ? "rules/" + r.id : "rules", r.id ? "PATCH" : "POST", {
        ...r,
        version: portfolio?.version,
      });
      close();
      await load();
      notify("Se guardó el beneficio " + r.name + ".");
    });
  }
  function submit() {
    void run(async () => {
      const req = await api<RequestRecord>("requests", "POST", {
        id: student!.id,
        rule: rule!.id,
        version: portfolio?.version,
      });
      navigate("Solicitudes");
      await load();
      notify("Solicitud registrada para " + req.student.name + ".");
    });
  }
  function resolve() {
    void run(async () => {
      await api("requests/" + record!.id, "PATCH", { state: decision, note });
      close();
      await load();
      notify("Decisión registrada en el historial.");
    });
  }
  const filtered = requests.filter(
    (r) =>
      (!state || r.state === state) &&
      (!filter || r.rule.id === filter) &&
      normalize(
        [
          r.student.name,
          r.student.doc,
          r.student.id,
          r.rule.name,
          r.student.university,
          r.id.slice(0, 8),
        ].join(" "),
      ).includes(normalize(term.trim())),
  );
  if (reverse) filtered.reverse();
  const selected = active.find((x) => x.id === scope);
  const eligible = (s: Student) =>
    selected ? evaluate(s, selected).eligible : available(s).length > 0;
  const count = students.filter(eligible).length;
  const ranked = students
    .filter(eligible)
    .sort((a, b) => b.average - a.average);
  const cards = [
    {
      name: "Estudiantes",
      value: unique(students),
      icon: Users,
      target: "Estudiantes",
      hint: students.length + " matrículas",
    },
    {
      name: "Beneficios activos",
      value: active.length,
      icon: Award,
      target: "Beneficios",
      hint: rules.length - active.length + " pausados",
    },
    {
      name: "En revisión",
      value: pending.length,
      icon: Clock3,
      target: "Solicitudes",
      hint: "Revisar solicitudes",
      state: "En revisión",
    },
    {
      name: "Aprobadas",
      value: requests.filter((r) => r.state === "Aprobada").length,
      icon: CheckCircle2,
      target: "Solicitudes",
      hint: "Ver historial",
      state: "Aprobada",
    },
  ];
  const wizard = dialog === "Nueva solicitud";
  const result = student && rule ? evaluate(student, rule) : null;
  const existing = student && rule ? match(student, rule) : undefined;
  function compare(s: Student) {
    return (
      <>
        {amountField}
        <div className="comparison">
          {[...active]
            .sort((a, b) => b.percent - a.percent)
            .map((r) => {
              const v = evaluate(s, r),
                current = match(s, r),
                saving = Math.round((base * r.percent) / 100);
              return (
                <div key={r.id}>
                  <div className="pair">
                    <b>{label(r)}</b>
                    <Tag
                      text={
                        current?.state ?? (v.eligible ? "Cumple" : "No cumple")
                      }
                    />
                  </div>
                  {v.eligible && validAmount ? (
                    <p>
                      Ahorraría {money(saving / 100)} · Pagaría{" "}
                      <b>{money((base - saving) / 100)}</b>
                    </p>
                  ) : (
                    <p>{v.reasons.join(" ")}</p>
                  )}
                  {current ? (
                    <button className="plain" onClick={() => details(current)}>
                      Ver solicitud
                      <ArrowRight />
                    </button>
                  ) : (
                    v.eligible && (
                      <button className="plain" onClick={() => start(s, r)}>
                        Solicitar
                        <ArrowRight />
                      </button>
                    )
                  )}
                </div>
              );
            })}
          {!active.length && <p>No hay beneficios activos.</p>}
        </div>
      </>
    );
  }
  return (
    <>
      {menu && (
        <button
          className="overlay"
          aria-label="Cerrar navegación"
          onClick={() => toggle(false)}
        />
      )}
      <aside className={menu ? "active" : ""}>
        <button
          className="mobile"
          aria-label={menu ? "Cerrar menú" : "Menú"}
          onClick={() => toggle(!menu)}
        >
          {menu ? <X /> : <Menu />}
        </button>
        <div className="brand">
          <i aria-hidden />
          {isCentral ? "UniConnect" : "UniBenefits"}
        </div>
        <nav>
          {nav.map(([name, Icon]) => (
            <button
              key={name}
              aria-current={page === name ? "page" : undefined}
              className={page === name ? "current" : ""}
              onClick={() => navigate(name)}
            >
              <Icon />
              {name}
              {name === "Solicitudes" && pending.length > 0 && (
                <em>{pending.length}</em>
              )}
            </button>
          ))}
        </nav>
        <a className="other" href={other}>
          <Landmark />
          {isCentral ? "UniBenefits" : "UniConnect"}
          <ArrowUpRight />
        </a>
        <div className="shortcuts">
          <button
            title="Buscar estudiante (Ctrl K)"
            aria-label="Búsqueda rápida"
            onClick={() => show("Buscar estudiante")}
          >
            <Search />
          </button>
          <button
            title={isCentral ? "Sincronizar" : "Actualizar"}
            aria-label={isCentral ? "Sincronizar" : "Actualizar"}
            disabled={busy}
            className="refresh"
            onClick={() =>
              run(async () => {
                if (isCentral) await api("sync", "POST");
                await load();
                notify("Datos actualizados.");
              })
            }
          >
            <RefreshCw />
          </button>
        </div>
      </aside>
      <main>
        <article>
          <div className="pair heading">
            <Campus />
            <div>
              <h1>
                {page === "Resumen"
                  ? "Panel de beneficios"
                  : page === "Estudiantes"
                    ? "Directorio estudiantil"
                    : page}
              </h1>
              <p>
                {
                  (
                    {
                      Resumen:
                        "Seguimiento de beneficios y solicitudes estudiantiles.",
                      Estudiantes: `${new Set(students.map((s) => s.doc)).size} estudiantes · ${students.length} matrículas · 3 universidades`,
                      Beneficios:
                        "Configurá la cobertura y los criterios de cada beneficio.",
                      Solicitudes:
                        "Revisá cada caso y consultá las decisiones registradas.",
                      Simulador:
                        "Compará cuánto pagaría un estudiante con cada opción por separado.",
                      Reportes:
                        "Consultá la actividad por universidad, período y beneficio.",
                      Fuentes:
                        "Registros de la última sincronización completa.",
                    } as Record<string, string>
                  )[page]
                }
              </p>
            </div>
            <div className="heroactions">
              {(page === "Resumen" || page === "Estudiantes") && (
                <button
                  className={page === "Resumen" ? "ghost" : "primary"}
                  disabled={!catalog || busy}
                  onClick={() => {
                    close();
                    show("Añadir estudiante");
                  }}
                >
                  <UserRoundPlus />
                  Añadir estudiante
                </button>
              )}
              {page !== "Estudiantes" &&
                !isCentral &&
                (page === "Beneficios" ? (
                  <button className="primary" onClick={() => editor()}>
                    <Plus />
                    Nuevo beneficio
                  </button>
                ) : (
                  page !== "Simulador" &&
                  page !== "Reportes" && (
                    <button
                      className="primary"
                      disabled={busy || !active.length}
                      onClick={() => start()}
                    >
                      <Plus />
                      Nueva solicitud
                    </button>
                  )
                ))}
            </div>
          </div>
          {!dialog && alert}
          {message && (
            <div className="toast" role="status">
              <CheckCircle2 size={20} />
              {message}
            </div>
          )}
          {!catalog && busy && <p>Cargando datos…</p>}
          {catalog && (
            <>
              {page === "Resumen" && (
                <>
                  <div className="metrics">
                    {cards.map(
                      ({ name, value, icon: Icon, target, hint, state }) => (
                        <button
                          key={name}
                          onClick={() => {
                            navigate(target);
                            if (state) limit(state);
                          }}
                        >
                          <span className="metric-icon">
                            <Icon />
                          </span>
                          <span>
                            {name}
                            <strong>{value}</strong>
                          </span>
                          <small>
                            {hint} <ChevronRight />
                          </small>
                        </button>
                      ),
                    )}
                  </div>
                  <div className="analysis">
                    <section className="panel">
                      <div className="pair">
                        <h2>Elegibilidad por universidad</h2>
                        <select
                          aria-label="Ver elegibilidad"
                          value={selected?.id ?? ""}
                          onChange={(e) => scopeTo(e.target.value)}
                        >
                          <option value="">Algún beneficio</option>
                          {active.map((r) => (
                            <option key={r.id} value={r.id}>
                              {r.name}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div className="distribution">
                        <div
                          className="ring"
                          style={{
                            background:
                              "conic-gradient(#307961 0 " +
                              (100 * count) / (students.length || 1) +
                              "%, #e9ebdf 0)",
                          }}
                        >
                          <div>
                            <strong>
                              {Math.round(
                                (100 * count) / (students.length || 1),
                              )}
                              %
                            </strong>
                            <small>
                              {count} de {students.length}
                            </small>
                          </div>
                        </div>
                        <div className="bars">
                          {schools.map((u, i) => {
                            const rows = students.filter(
                                (s) => s.university === u,
                              ),
                              n = rows.filter(eligible).length;
                            return (
                              <button
                                key={u}
                                onClick={() => {
                                  show(u);
                                }}
                              >
                                <span>
                                  {u}
                                  <b>
                                    {n} / {rows.length}
                                  </b>
                                </span>
                                <div>
                                  <i
                                    style={{
                                      width:
                                        (100 * n) / (rows.length || 1) + "%",
                                    }}
                                  />
                                </div>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                      <small>
                        Matrículas que cumplen los requisitos de la opción
                        seleccionada.
                      </small>
                    </section>
                    <section className="panel stack">
                      <div className="pair">
                        <h2>Beneficios</h2>
                        <button
                          className="plain"
                          onClick={() => navigate("Beneficios")}
                        >
                          Gestionar
                          <ChevronRight />
                        </button>
                      </div>
                      {active.slice(0, 3).map((r) => (
                        <button
                          className="offering"
                          key={r.id}
                          onClick={() => start(undefined, r)}
                        >
                          <RuleIcon r={r} />
                          <span>
                            {r.name}
                            <small>Mínimo {r.minimum}/100</small>
                          </span>
                          <strong>{r.percent}%</strong>
                        </button>
                      ))}
                      {!active.length && (
                        <p>Activá un beneficio para recibir solicitudes.</p>
                      )}
                    </section>
                  </div>
                  <section className="panel">
                    <div className="pair">
                      <h2>
                        {requests.length
                          ? "Solicitudes recientes"
                          : "Matrículas que cumplen los requisitos"}
                      </h2>
                      <button
                        className="plain"
                        onClick={() =>
                          requests.length
                            ? navigate("Solicitudes")
                            : show("Matrículas elegibles")
                        }
                      >
                        Ver todas
                        <ChevronRight />
                      </button>
                    </div>
                    {requests.length ? (
                      <RequestList
                        items={requests.slice(0, 5)}
                        open={details}
                      />
                    ) : (
                      <div className="scroll">
                        <table className="list ranking">
                          <thead>
                            <tr>
                              {[
                                "Estudiante",
                                "Universidad",
                                "Promedio",
                                "Opciones",
                                "",
                              ].map((s) => (
                                <th key={s}>{s}</th>
                              ))}
                            </tr>
                          </thead>
                          <tbody>
                            {ranked.slice(0, 5).map((s) => (
                              <tr key={s.id} onClick={() => profile(s)}>
                                <td>
                                  <Identity s={s} />
                                </td>
                                <td>{s.university}</td>
                                <td>
                                  <b>{s.average}</b> / 100
                                </td>
                                <td>{available(s).length} disponibles</td>
                                <td>
                                  <button className="plain">
                                    Comparar
                                    <ArrowRight />
                                  </button>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                        {!ranked.length && (
                          <p>No hay matrículas elegibles con esta selección.</p>
                        )}
                      </div>
                    )}
                  </section>
                </>
              )}
              {page === "Estudiantes" && (
                <Directory students={students} open={profile} />
              )}
              {page === "Fuentes" && (
                <div className="grid">
                  {schools.map((u, i) => {
                    const list = students.filter((s) => s.university === u);
                    return (
                      <section key={u} className="card">
                        <Landmark />
                        <h3>{u}</h3>
                        <p>
                          {list.length} matrículas · Escala 0–{[100, 20, 10][i]}
                          <br />
                          Promedio consolidado{" "}
                          {(
                            list.reduce((a, s) => a + s.average, 0) /
                            (list.length || 1)
                          ).toFixed(1)}
                          /100
                        </p>
                        <small>{date(catalog.updated)}</small>
                        <button onClick={() => show(u)}>
                          Ver matrículas
                          <ArrowRight />
                        </button>
                      </section>
                    );
                  })}
                </div>
              )}
              {page === "Beneficios" && (
                <div className="grid">
                  {rules.map((r) => (
                    <section key={r.id} className={"card " + kindOf(r)}>
                      <div className="pair">
                        <RuleIcon r={r} />
                        <strong>{r.percent}%</strong>
                      </div>
                      <h3>{r.name}</h3>
                      <p>{info(r)}</p>
                      <small>
                        {r.paused
                          ? "Pausado"
                          : students.filter((s) => evaluate(s, r).eligible)
                              .length + " matrículas elegibles"}
                      </small>
                      <div className="actions">
                        <button onClick={() => editor(r)}>
                          <Pencil />
                          Editar
                        </button>
                        <button
                          onClick={() => {
                            select(r);
                            show(
                              r.paused
                                ? "Reactivar beneficio"
                                : "Pausar beneficio",
                            );
                          }}
                        >
                          {r.paused ? <Play /> : <Pause />}
                          {r.paused ? "Reactivar" : "Pausar"}
                        </button>
                      </div>
                      <button
                        disabled={r.paused}
                        onClick={() => start(undefined, r)}
                      >
                        Nueva solicitud
                        <ArrowRight />
                      </button>
                    </section>
                  ))}
                </div>
              )}
              {page === "Solicitudes" && (
                <section className="panel">
                  <div className="pair">
                    <h2>Historial · {filtered.length}</h2>
                    <button
                      disabled={!filtered.length}
                      onClick={() =>
                        download(
                          [
                            [
                              "Folio",
                              "Matrícula",
                              "Nombre",
                              "Universidad",
                              "Beneficio",
                              "Cobertura (%)",
                              "Estado",
                              "Registro",
                              "Resolución",
                              "Motivo",
                            ],
                            ...filtered.map((r) => [
                              r.id,
                              r.student.id,
                              r.student.name,
                              r.student.university,
                              r.rule.name,
                              r.rule.percent,
                              r.state,
                              date(r.created),
                              r.closed ? date(r.closed) : "",
                              r.note,
                            ]),
                          ],
                          "solicitudes",
                        )
                      }
                    >
                      <Download />
                      Exportar CSV
                    </button>
                  </div>
                  <label className="search">
                    <Search />
                    <input
                      type="search"
                      placeholder="Buscar por estudiante, universidad o folio"
                      value={term}
                      onChange={(e) => find(e.target.value)}
                    />
                  </label>
                  <div className="filters">
                    <select
                      aria-label="Estado de solicitud"
                      value={state}
                      onChange={(e) => limit(e.target.value)}
                    >
                      <option value="">Todos los estados</option>
                      {states.map((v) => (
                        <option key={v}>{v}</option>
                      ))}
                    </select>
                    <select
                      aria-label="Beneficio"
                      value={filter}
                      onChange={(e) => setFilter(e.target.value)}
                    >
                      <option value="">Todos los beneficios</option>
                      {rules.map((r) => (
                        <option value={r.id} key={r.id}>
                          {r.name}
                        </option>
                      ))}
                    </select>
                    <button onClick={() => sort(!reverse)}>
                      <ArrowUpDown />
                      {reverse ? "Más antiguas" : "Más recientes"}
                    </button>
                    <button
                      className="plain"
                      onClick={() => {
                        setFilter("");
                        limit("");
                        find("");
                        sort(false);
                      }}
                    >
                      Limpiar
                    </button>
                  </div>
                  <RequestList items={filtered} open={details} />
                </section>
              )}
              {page === "Reportes" && (
                <Reports
                  students={students}
                  rules={rules}
                  requests={requests}
                  open={details}
                />
              )}
              {page === "Simulador" && (
                <div className="sim">
                  <section className="panel">
                    <h2>Elegí una matrícula</h2>
                    <Selector
                      students={students}
                      selectedId={student?.id}
                      pick={(s) => {
                        pick(s);
                        if (window.innerWidth < 700)
                          requestAnimationFrame(() =>
                            document
                              .querySelector(".sim section:last-child")
                              ?.scrollIntoView({ behavior: "smooth" }),
                          );
                      }}
                    />
                  </section>
                  <section className="panel">
                    <h2>Comparación de cuotas</h2>
                    {student ? (
                      <>
                        <Profile s={student} />
                        {student.local && (
                          <button
                            className="editstudent"
                            onClick={() => {
                              fail("");
                              show("Editar estudiante");
                            }}
                          >
                            <EditStudent />
                            Editar estudiante
                          </button>
                        )}
                        {students
                          .filter(
                            (s) => s.doc === student.doc && s.id !== student.id,
                          )
                          .map((s) => (
                            <button
                              key={s.id}
                              className="linkedrow"
                              onClick={() => profile(s)}
                            >
                              {s.university} · {s.career} <ArrowRight />
                            </button>
                          ))}
                        {compare(student)}
                      </>
                    ) : (
                      <div className="empty">
                        <Calculator size={32} />
                        <p>
                          Seleccioná un estudiante para consultar sus opciones.
                        </p>
                      </div>
                    )}
                  </section>
                </div>
              )}
            </>
          )}
        </article>
      </main>
      {dialog && (
        <Modal
          key={dialog}
          title={dialog}
          close={() => {
            if (!busy) close();
          }}
        >
          {alert}
          {(dialog === "Añadir estudiante" ||
            dialog === "Editar estudiante") && (
            <Registration
              current={student}
              all={students}
              busy={busy}
              save={(input) =>
                void run(async () => {
                  const saved = await api<Student>(
                    student
                      ? "students/" + encodeURIComponent(student.id)
                      : "students",
                    student ? "PATCH" : "POST",
                    input,
                  );
                  setCatalog(
                    (prev) =>
                      prev && {
                        ...prev,
                        students: [
                          saved,
                          ...prev.students.filter((s) => s.id !== saved.id),
                        ],
                      },
                  );
                  profile(saved);
                  notify(student ? "Cambios guardados." : "Matrícula creada.");
                  await load();
                })
              }
            />
          )}
          {(dialog === "Buscar estudiante" ||
            schools.includes(dialog) ||
            dialog === "Matrículas elegibles") && (
            <Selector
              students={
                dialog === "Buscar estudiante"
                  ? students
                  : dialog === "Matrículas elegibles"
                    ? ranked
                    : (isCentral ? students : ranked).filter(
                        (s) => s.university === dialog,
                      )
              }
              pick={profile}
            />
          )}
          {dialog === "Ficha académica" && student && (
            <>
              <Profile s={student} />
              {student.local && (
                <button
                  className="editstudent"
                  onClick={() => {
                    fail("");
                    show("Editar estudiante");
                  }}
                >
                  <EditStudent />
                  Editar estudiante
                </button>
              )}
              {students
                .filter((s) => s.doc === student.doc && s.id !== student.id)
                .map((s) => (
                  <button
                    key={s.id}
                    className="linkedrow"
                    onClick={() => profile(s)}
                  >
                    {s.university} · {s.career} <ArrowRight />
                  </button>
                ))}
              {isCentral ? (
                <>
                  <p>
                    Nota de origen ·{" "}
                    {Number(
                      (
                        student.average /
                        ({ A: 1, B: 5, C: 10 }[student.id[1]] || 1)
                      ).toFixed(2),
                    )}{" "}
                    sobre {{ A: 100, B: 20, C: 10 }[student.id[1]]}
                  </p>
                  <a
                    className="primary wide"
                    href={
                      other + "/?matricula=" + encodeURIComponent(student.id)
                    }
                  >
                    Comparar beneficios
                    <ArrowUpRight />
                  </a>
                </>
              ) : (
                <>
                  <h3>Beneficios por matrícula</h3>
                  {compare(student)}
                  <h3>Historial de solicitudes</h3>
                  {requests
                    .filter((r) => r.student.id === student.id)
                    .map((r) => (
                      <button
                        className="wide"
                        key={r.id}
                        onClick={() => details(r)}
                      >
                        {r.rule.name}
                        <Tag text={r.state} />
                      </button>
                    ))}
                  {!requests.some((r) => r.student.id === student.id) && (
                    <p>Sin solicitudes registradas.</p>
                  )}
                </>
              )}
            </>
          )}
          {wizard && (
            <>
              <div className="steps">
                <b className={!student ? "selected" : ""}>1. Matrícula</b>
                <b className={student && !rule ? "selected" : ""}>
                  2. Beneficio
                </b>
                <b className={result ? "selected" : ""}>3. Revisión</b>
              </div>
              {!student ? (
                <>
                  {rule && <p>{label(rule)}</p>}
                  <Selector students={students} pick={pick} />
                </>
              ) : (
                <>
                  <Profile s={student} />
                  {student.local && (
                    <button
                      className="editstudent"
                      onClick={() => {
                        fail("");
                        show("Editar estudiante");
                      }}
                    >
                      <EditStudent />
                      Editar estudiante
                    </button>
                  )}
                  {students
                    .filter((s) => s.doc === student.doc && s.id !== student.id)
                    .map((s) => (
                      <button
                        key={s.id}
                        className="linkedrow"
                        onClick={() => profile(s)}
                      >
                        {s.university} · {s.career} <ArrowRight />
                      </button>
                    ))}
                  <button
                    className="plain"
                    disabled={busy}
                    onClick={() => {
                      pick(undefined);
                      fail("");
                    }}
                  >
                    <ArrowLeft />
                    Cambiar matrícula
                  </button>
                  {!rule ? (
                    <div className="comparison">
                      {active.map((r) => (
                        <button
                          className="wide pair"
                          key={r.id}
                          onClick={() => select(r)}
                        >
                          {label(r)}
                          <Tag
                            text={
                              evaluate(student, r).eligible
                                ? "Cumple"
                                : "No cumple"
                            }
                          />
                        </button>
                      ))}
                    </div>
                  ) : (
                    <>
                      <h3>{label(rule)}</h3>
                      <p>{info(rule)}</p>
                      <button
                        className="plain"
                        disabled={busy}
                        onClick={() => {
                          select(undefined);
                          fail("");
                        }}
                      >
                        Cambiar beneficio
                      </button>
                      {existing ? (
                        <button
                          className="wide"
                          onClick={() => details(existing)}
                        >
                          Ver solicitud vigente
                          <ChevronRight />
                        </button>
                      ) : result?.eligible ? (
                        <>
                          <div className="notice">
                            Cumple los requisitos. El registro quedará en
                            revisión.
                          </div>
                          <button
                            disabled={busy}
                            className="primary wide"
                            onClick={submit}
                          >
                            Registrar solicitud
                          </button>
                        </>
                      ) : (
                        <div className="alert">{result?.reasons.join(" ")}</div>
                      )}
                    </>
                  )}
                </>
              )}
            </>
          )}
          {["Nuevo beneficio", "Editar beneficio"].includes(dialog) && (
            <RuleForm
              rule={rule}
              students={students}
              busy={busy}
              save={changeRule}
            />
          )}
          {rule &&
            ["Pausar beneficio", "Reactivar beneficio"].includes(dialog) && (
              <>
                <h3>{rule.name}</h3>
                <p>
                  {rule.paused
                    ? "Volverá a recibir solicitudes."
                    : "Se detendrán las nuevas solicitudes. Las ya registradas seguirán disponibles para revisión."}
                </p>
                <button
                  className="primary wide"
                  disabled={busy}
                  onClick={() => changeRule({ ...rule, paused: !rule.paused })}
                >
                  Confirmar
                </button>
              </>
            )}
          {record && (
            <>
              <Receipt r={record} />
              <div className="noPrint">
                <button className="plain" onClick={() => window.print()}>
                  <Printer />
                  Imprimir comprobante
                </button>
                {!record.closed && (
                  <>
                    <label>
                      Motivo de la decisión
                      <textarea
                        maxLength={300}
                        placeholder="Escribí al menos 3 caracteres"
                        value={note}
                        onChange={(e) => write(e.target.value)}
                      />
                    </label>
                    {decision ? (
                      <>
                        <p>
                          La solicitud quedará como <b>{decision}</b>. La
                          decisión será definitiva.
                        </p>
                        <div className="pair">
                          <button disabled={busy} onClick={() => decide("")}>
                            Volver
                          </button>
                          <button
                            disabled={busy || note.trim().length < 3}
                            className="primary"
                            onClick={resolve}
                          >
                            Confirmar decisión
                          </button>
                        </div>
                      </>
                    ) : (
                      <div className="pair">
                        <button
                          disabled={busy || note.trim().length < 3}
                          onClick={() => decide("Rechazada")}
                        >
                          Rechazar
                        </button>
                        <button
                          className="primary"
                          disabled={busy || note.trim().length < 3}
                          onClick={() => decide("Aprobada")}
                        >
                          Aprobar
                        </button>
                      </div>
                    )}
                  </>
                )}
              </div>
            </>
          )}
        </Modal>
      )}
    </>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
