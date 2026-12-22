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
  (r.id === "academica" ? " · Desde semestre " + r.semester : "") +
  " · Matrícula activa";
function Tag({ text }: { text: string }) {
  return (
    <span
      className={
        "tag " +
        (text === "Activo" || text === "Aprobada"
          ? "green"
          : text === "En revisión"
            ? "orange"
            : text === "Rechazada"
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
  const Icon = iconMap[r.id];
  return (
    <span className={"tile " + r.id}>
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
  const content = cells
    .map((row) =>
      row.map((v) => '"' + String(v).replaceAll('"', '""') + '"').join(";"),
    )
    .join("\r\n");
  const a = document.createElement("a");
  a.href = URL.createObjectURL(
    new Blob(["\uFEFF" + content], { type: "text/csv;charset=utf-8" }),
  );
  a.download = "matriculas.csv";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
function Directory({
  students,
  open,
}: {
  students: Student[];
  open: (s: Student) => void;
}) {
  const [q, search] = useState(""),
    [filters, set] = useState<Record<string, string>>({}),
    [page, go] = useState(0);
  const rows = students.filter(
    (s) =>
      normalize(s.name + " " + s.id + " " + s.doc).includes(
        normalize(q.trim()),
      ) &&
      Object.entries(filters).every(
        ([k, v]) =>
          !v ||
          (k === "min" ? s.average >= Number(v) : s[k as keyof Student] === v),
      ),
  );
  const update = (k: string, v: string) => {
    go(0);
    set({ ...filters, [k]: v });
  };
  const current = Math.min(page, Math.max(0, Math.ceil(rows.length / 8) - 1));
  return (
    <section className="panel">
      <div className="pair">
        <h2>
          Matrículas <span className="count">{rows.length}</span>
        </h2>
        <button
          className="plain"
          disabled={!rows.length}
          onClick={() => csv(rows)}
        >
          <Download />
          Exportar CSV
        </button>
      </div>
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
        <button
          className="plain"
          onClick={() => {
            go(0);
            set({});
            search("");
          }}
        >
          Limpiar
        </button>
      </div>
      <div className="scroll">
        <table>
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
                <td>{s.university}</td>
                <td>{s.career}</td>
                <td>
                  <b>{s.average}</b>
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
        <p>No hay coincidencias. Probá con otros filtros.</p>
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
function App() {
  const [page, go] = useState(isCentral ? "Estudiantes" : "Beneficios"),
    [menu, toggle] = useState(false);
  const [catalog, setCatalog] = useState<Catalog>(),
    [portfolio, setPortfolio] = useState<Portfolio>(),
    [error, fail] = useState(""),
    [message, notify] = useState(""),
    [busy, setBusy] = useState(false);
  const [chosen, choose] = useState<Student>(),
    [rule, select] = useState<Rule>(),
    [result, setResult] = useState<Result>(),
    [record, view] = useState<RequestRecord>(),
    [editing, edit] = useState(false);
  const [query, search] = useState(""),
    [state, setState] = useState(""),
    [note, write] = useState(""),
    [term, find] = useState("");
  const modal = !!(chosen || rule || record);
  function close() {
    if (busy) return;
    choose(undefined);
    select(undefined);
    setResult(undefined);
    view(undefined);
    edit(false);
    search("");
    write("");
    fail("");
  }
  function navigate(next: string) {
    close();
    go(next);
    toggle(false);
    setState("");
    find("");
    notify("");
  }
  async function load() {
    const [c, p] = await Promise.all([
      api<Catalog>("students"),
      isCentral ? undefined : api<Portfolio>("portfolio"),
    ]);
    setCatalog(c);
    setPortfolio(p);
  }
  async function run(action: () => Promise<void>) {
    setBusy(true);
    fail("");
    notify("");
    try {
      await action();
    } catch (e) {
      fail(e instanceof Error ? e.message : "No se pudo conectar");
    } finally {
      setBusy(false);
    }
  }
  useEffect(() => {
    document.title = isCentral ? "UniConnect SCZ" : "UniBenefits SCZ";
    void run(load);
  }, []);
  const students = catalog?.students ?? [],
    requests = portfolio?.requests ?? [],
    rules = portfolio?.rules ?? [];
  const pending = requests.filter((r) => r.state === "En revisión").length;
  const matching = students.filter((s) =>
    normalize([s.name, s.doc, s.id, s.university].join(" ")).includes(
      normalize(query.trim()),
    ),
  );
  const filtered = requests.filter(
    (r) =>
      (!state || state === r.state) &&
      normalize(
        [r.student.name, r.student.doc, r.student.id, r.rule.name].join(" "),
      ).includes(normalize(term.trim())),
  );
  const nav = isCentral
    ? ([
        ["Estudiantes", Users],
        ["Fuentes", Landmark],
      ] as const)
    : ([
        ["Beneficios", Layers],
        ["Estudiantes", Users],
        ["Solicitudes", FileText],
        ["Requisitos", Settings2],
      ] as const);
  const alert = error && (
    <p className="alert" role="alert">
      {error}
    </p>
  );
  function submit() {
    void run(async () => {
      const req = await api<RequestRecord>("requests", "POST", {
        id: chosen!.id,
        rule: rule!.id,
      });
      close();
      go("Solicitudes");
      setState("");
      find("");
      notify("Solicitud registrada para " + req.student.name + ".");
      await load();
    });
  }
  function resolve(decision: string) {
    void run(async () => {
      await api("requests/" + record!.id, "PATCH", { state: decision, note });
      close();
      notify("Decisión guardada en el historial.");
      await load();
    });
  }
  function requestTable(list: RequestRecord[]) {
    return list.length ? (
      <div className="scroll">
        <table>
          <thead>
            <tr>
              {["Estudiante", "Beneficio", "Fecha", "Estado", ""].map((x) => (
                <th key={x}>{x}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {list.map((r) => (
              <tr key={r.id} onClick={() => view(r)}>
                <td>
                  <Identity s={r.student} />
                </td>
                <td>{r.rule.name}</td>
                <td>{date(r.created)}</td>
                <td>
                  <Tag text={r.state} />
                </td>
                <td>
                  <button aria-label="Abrir solicitud" className="plain">
                    <ChevronRight />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    ) : (
      <div className="empty">
        <ClipboardCheck size={32} />
        <b>
          {requests.length ? "Sin coincidencias" : "Todavía no hay solicitudes"}
        </b>
        <p>
          {requests.length
            ? "Revisá los filtros."
            : "Evaluá una matrícula para iniciar la primera solicitud."}
        </p>
      </div>
    );
  }
  return (
    <>
      <aside className={menu ? "active" : ""}>
        <div className="brand">
          <span>
            <GraduationCap size={26} />
          </span>
          {isCentral ? "UniConnect" : "UniBenefits"}
          <button
            className="mobile"
            aria-label="Cerrar menú"
            onClick={() => toggle(false)}
          >
            <X />
          </button>
        </div>
        <nav>
          {nav.map(([name, Icon]) => (
            <button
              key={name}
              className={page === name ? "current" : ""}
              onClick={() => navigate(name)}
            >
              <Icon />
              {name}
              {name === "Solicitudes" && pending > 0 && <em>{pending}</em>}
            </button>
          ))}
        </nav>
        <a className="other" href={other}>
          <Landmark />
          {isCentral ? "UniBenefits" : "UniConnect"}
          <ArrowUpRight />
        </a>
        <div className="footer">
          Santa Cruz de la Sierra
          <small>Entorno académico · Datos ficticios</small>
        </div>
      </aside>
      <main>
        <header>
          <button
            className="mobile"
            aria-label="Menú"
            onClick={() => toggle(true)}
          >
            <Menu />
          </button>
          <span>{isCentral ? "UniConnect" : "UniBenefits"} SCZ</span>
          <ChevronRight />
          {page}
          <button
            disabled={busy}
            className="plain refresh"
            onClick={() =>
              run(async () => {
                if (isCentral) await api("sync", "POST");
                await load();
                notify("Datos actualizados.");
              })
            }
          >
            <RefreshCw />
            {isCentral ? "Sincronizar" : "Actualizar"}
          </button>
        </header>
        <article>
          <div className="pair heading">
            <div>
              <h1>
                {page === "Beneficios" ? "Beneficios estudiantiles" : page}
              </h1>
              <p>
                {page === "Beneficios"
                  ? "Consultá los requisitos y registrá solicitudes por matrícula."
                  : page === "Estudiantes"
                    ? "Explorá los registros académicos de las tres universidades."
                    : page === "Solicitudes"
                      ? "Revisá las solicitudes y consultá las decisiones anteriores."
                      : page === "Fuentes"
                        ? "Última sincronización completa del catálogo."
                        : "Los cambios solo se aplican a evaluaciones nuevas."}
              </p>
            </div>
            {!isCentral && page !== "Requisitos" && (
              <button
                className="primary"
                disabled={busy || !portfolio}
                onClick={() => select(rules[0])}
              >
                <Plus />
                Nueva solicitud
              </button>
            )}
          </div>
          {!modal && alert}
          {message && (
            <div className="notice" role="status">
              {message}
            </div>
          )}
          {!catalog && busy && <p>Cargando datos…</p>}
          {catalog && (
            <>
              {page === "Beneficios" && (
                <>
                  <div className="stats">
                    {(
                      [
                        [
                          Users,
                          "Estudiantes",
                          new Set(students.map((s) => s.doc)).size,
                          "Estudiantes",
                        ],
                        [Clock3, "En revisión", pending, "Solicitudes"],
                        [
                          CheckCircle2,
                          "Aprobadas",
                          requests.filter((r) => r.state === "Aprobada").length,
                          "Solicitudes",
                        ],
                      ] as const
                    ).map(([Icon, title, value, target]) => (
                      <button
                        key={title}
                        onClick={() => {
                          navigate(target);
                          if (title !== "Estudiantes")
                            setState(
                              title === "Aprobadas" ? "Aprobada" : title,
                            );
                        }}
                      >
                        <Icon />
                        <span>{title}</span>
                        <strong>{value}</strong>
                      </button>
                    ))}
                  </div>
                  <div className="pair section">
                    <h2>Beneficios disponibles</h2>
                    <button
                      className="plain"
                      onClick={() => navigate("Requisitos")}
                    >
                      <SlidersHorizontal />
                      Editar requisitos
                    </button>
                  </div>
                </>
              )}
              {(page === "Beneficios" || page === "Requisitos") && (
                <div className="grid">
                  {rules.map((r) => (
                    <section key={r.id} className={"card " + r.id}>
                      <div className="pair">
                        <RuleIcon r={r} />
                        <strong>{r.percent}%</strong>
                      </div>
                      <h3>{r.name}</h3>
                      <p>
                        Promedio mínimo de <b>{r.minimum}/100</b>
                        <br />
                        {r.id === "academica"
                          ? "Desde el semestre " + r.semester + " · "
                          : ""}
                        Matrícula activa
                      </p>
                      <button
                        onClick={() => {
                          edit(page === "Requisitos");
                          select(r);
                        }}
                      >
                        {page === "Requisitos"
                          ? "Modificar"
                          : "Evaluar estudiante"}
                        <ArrowRight />
                      </button>
                    </section>
                  ))}
                </div>
              )}
              {page === "Beneficios" && (
                <section className="panel">
                  <div className="pair">
                    <h2>Solicitudes recientes</h2>
                    <button
                      className="plain"
                      onClick={() => navigate("Solicitudes")}
                    >
                      Ver todas
                      <ChevronRight />
                    </button>
                  </div>
                  {requestTable(requests.slice(0, 4))}
                </section>
              )}
              {page === "Estudiantes" && (
                <Directory students={students} open={(s) => choose(s)} />
              )}
              {page === "Fuentes" && (
                <div className="grid">
                  {["A", "B", "C"].map((k, i) => (
                    <section key={k} className="card">
                      <Landmark />
                      <h3>Universidad {k}</h3>
                      <p>
                        {
                          students.filter((s) => s.university.endsWith(k))
                            .length
                        }{" "}
                        matrículas · Escala 0–{[100, 20, 10][i]}
                      </p>
                      <small>{date(catalog.updated)}</small>
                    </section>
                  ))}
                </div>
              )}
              {page === "Solicitudes" && (
                <section className="panel">
                  <div className="pair">
                    <h2>Historial</h2>
                    <select
                      aria-label="Filtrar por estado"
                      value={state}
                      onChange={(e) => setState(e.target.value)}
                    >
                      <option value="">Todos los estados</option>
                      {["En revisión", "Aprobada", "Rechazada"].map((v) => (
                        <option key={v}>{v}</option>
                      ))}
                    </select>
                  </div>
                  <label className="search">
                    <Search />
                    <input
                      placeholder="Buscar por estudiante, matrícula o beneficio"
                      value={term}
                      onChange={(e) => find(e.target.value)}
                    />
                  </label>
                  {requestTable(filtered)}
                </section>
              )}
            </>
          )}
        </article>
      </main>
      {modal && (
        <Modal
          title={
            editing
              ? "Editar requisitos"
              : record
                ? "Detalle de solicitud"
                : rule
                  ? "Evaluar beneficio"
                  : "Ficha académica"
          }
          close={close}
        >
          {alert}
          {record ? (
            <>
              <Profile s={record.student} />
              <h3>
                {record.rule.name} · {record.rule.percent}%
              </h3>
              <p>{info(record.rule)}</p>
              <Tag text={record.state} />
              <p>Registrada el {date(record.created)}</p>
              {record.closed ? (
                <>
                  <p>Resuelta el {date(record.closed)}</p>
                  <b>Motivo</b>
                  <p>{record.note}</p>
                </>
              ) : (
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
                  <div className="pair">
                    <button
                      disabled={busy || note.trim().length < 3}
                      onClick={() => resolve("Rechazada")}
                    >
                      Rechazar
                    </button>
                    <button
                      disabled={busy || note.trim().length < 3}
                      className="primary"
                      onClick={() => resolve("Aprobada")}
                    >
                      Aprobar
                    </button>
                  </div>
                </>
              )}
            </>
          ) : editing && rule ? (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const data = new FormData(e.currentTarget);
                run(async () => {
                  await api("rules/" + rule.id, "PATCH", {
                    minimum: Number(data.get("min")),
                    percent: Number(data.get("pct")),
                    semester: Number(data.get("sem")),
                    version: portfolio?.version,
                  });
                  close();
                  notify("Requisitos guardados.");
                  await load();
                });
              }}
            >
              <h3>{rule.name}</h3>
              <label>
                Promedio mínimo
                <input
                  name="min"
                  type="number"
                  required
                  min={0}
                  max={100}
                  defaultValue={rule.minimum}
                />
              </label>
              <label>
                Porcentaje de cobertura
                <input
                  name="pct"
                  type="number"
                  required
                  min={1}
                  max={100}
                  defaultValue={rule.percent}
                />
              </label>
              {rule.id === "academica" && (
                <label>
                  Semestre mínimo
                  <input
                    name="sem"
                    type="number"
                    required
                    min={1}
                    max={30}
                    defaultValue={rule.semester}
                  />
                </label>
              )}
              <button disabled={busy} className="primary">
                Guardar cambios
              </button>
            </form>
          ) : (
            <>
              {rule && (
                <>
                  <label>
                    Beneficio
                    <select
                      value={rule.id}
                      onChange={(e) => {
                        select(rules.find((r) => r.id === e.target.value));
                        setResult(undefined);
                        fail("");
                      }}
                    >
                      {rules.map((r) => (
                        <option value={r.id} key={r.id}>
                          {r.name} · {r.percent}%
                        </option>
                      ))}
                    </select>
                  </label>
                  <p>{info(rule)}</p>
                </>
              )}
              {chosen ? (
                <>
                  <Profile s={chosen} />
                  {rule ? (
                    <>
                      <button
                        className="plain"
                        onClick={() => {
                          choose(undefined);
                          setResult(undefined);
                          fail("");
                        }}
                      >
                        <ArrowLeft />
                        Cambiar matrícula
                      </button>
                      {result ? (
                        <>
                          <div className={result.eligible ? "notice" : "alert"}>
                            {result.eligible
                              ? "Cumple los requisitos para solicitar el " +
                                result.rule.percent +
                                "%."
                              : result.reasons.join(" ")}
                          </div>
                          {result.eligible && (
                            <button
                              className="primary wide"
                              disabled={busy}
                              onClick={submit}
                            >
                              Registrar solicitud
                            </button>
                          )}
                        </>
                      ) : (
                        <button
                          className="primary wide"
                          disabled={busy}
                          onClick={() =>
                            run(async () => {
                              const r = await api<Result>("evaluate", "POST", {
                                id: chosen.id,
                                rule: rule.id,
                              });
                              setResult(r);
                              select(r.rule);
                            })
                          }
                        >
                          Comprobar requisitos
                        </button>
                      )}
                    </>
                  ) : isCentral ? (
                    <a className="primary wide" href={other}>
                      Abrir UniBenefits <ArrowUpRight />
                    </a>
                  ) : (
                    <button
                      className="primary wide"
                      onClick={() => select(rules[0])}
                    >
                      Evaluar beneficio
                    </button>
                  )}
                </>
              ) : (
                <>
                  <label className="search">
                    <Search />
                    <input
                      placeholder="Nombre, documento o matrícula"
                      value={query}
                      onChange={(e) => search(e.target.value)}
                    />
                  </label>
                  <div className="choices">
                    {matching.map((s) => (
                      <button key={s.id} onClick={() => choose(s)}>
                        <Identity s={s} />
                        <strong>{s.average}/100</strong>
                      </button>
                    ))}
                    {!matching.length && <p>Sin coincidencias.</p>}
                  </div>
                </>
              )}
            </>
          )}
        </Modal>
      )}
    </>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
