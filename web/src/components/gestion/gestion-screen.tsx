"use client";

import { useCallback, useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { BrandLogo } from "@/components/site/brand-logo";
import { useAppLang } from "@/i18n/app";
import { useGestionText } from "@/i18n/gestion";
import { requestMagicLink } from "@/lib/auth";
import { KEY_ROLE, demoRole, gestionApi, resetDemo, type Lists } from "@/lib/gestion/data";
import { todayInCeuta } from "@/lib/gestion/stats";
import type { GestionCity, GestionMe, GestionPlace, StaffRole } from "@/lib/gestion/types";
import { getSupabaseBrowser } from "@/lib/supabase-browser";
import type { Catalog } from "@/lib/types";
import { DataView } from "./data-view";
import { PeopleView } from "./people-view";
import { ProposalsView } from "./proposals-view";
import { PlaceEditor, blankPlace } from "./place-editor";
import { PlacesView } from "./places-view";
import { StatsView } from "./stats-view";
import { TeamView } from "./team-view";
import { Note, Spinner, input } from "./ui";

type Section = "estadisticas" | "sitios" | "eventos" | "datos" | "propuestas" | "personas" | "equipo";

// La sección va en el hash (#sitios/plaza-de-africa): se puede compartir un enlace y el botón atrás funciona.
function subscribe(cb: () => void) {
  window.addEventListener("hashchange", cb);
  return () => window.removeEventListener("hashchange", cb);
}
const readHash = () => decodeURIComponent(location.hash.slice(1));
function go(hash: string) {
  location.hash = hash;
}

const ICONS: Record<Section, string> = {
  estadisticas: "M4 20V10m6 10V4m6 16v-7m4 7H3",
  sitios: "M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21Zm0-9a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5Z",
  eventos: "M7 3v3m10-3v3M4 9h16M5 5h14a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1Z",
  datos: "M12 3v12m0 0-4-4m4 4 4-4M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2",
  propuestas: "M4 13h4l2 3h4l2-3h4M5 5h14l1 8v6a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1v-6l1-8Z",
  personas: "M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm-7 10a7 7 0 0 1 14 0m1-10a3 3 0 1 0 0-6m5 16a6 6 0 0 0-4-5.7",
  equipo: "M12 3 4 6v6c0 4.5 3.4 8.3 8 9 4.6-.7 8-4.5 8-9V6l-8-3Zm-3 9 2 2 4-4",
};

function Icon({ d }: { d: string }) {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={d} />
    </svg>
  );
}

export function GestionScreen({ catalog }: { catalog: Catalog }) {
  const t = useGestionText();
  const [lang, setLang] = useAppLang();
  const api = useMemo(() => gestionApi(catalog), [catalog]);
  const hash = useSyncExternalStore(subscribe, readHash, () => "");
  const [me, setMe] = useState<GestionMe | null | undefined>(undefined);
  const [citySlug, setCitySlug] = useState<string | null>(null);
  const [places, setPlaces] = useState<GestionPlace[] | null>(null);
  const [lists, setLists] = useState<Lists | null>(null);
  const [failed, setFailed] = useState(false);
  const [role, setRoleState] = useState<StaffRole>("admin");
  const [now] = useState(() => Date.now());
  const today = useMemo(() => todayInCeuta(new Date(now)), [now]);

  const loadMe = useCallback(() => {
    api.me().then(
      (m) => {
        setMe(m);
        if (api.demo) setRoleState(demoRole());
      },
      () => setFailed(true),
    );
  }, [api]);
  useEffect(loadMe, [loadMe]);

  const city: GestionCity | null = me?.cities.find((c) => c.slug === citySlug) ?? me?.cities[0] ?? null;

  useEffect(() => {
    if (!city) return;
    let live = true;
    Promise.all([api.places(city.slug), api.lists(city.slug)]).then(
      ([p, l]) => {
        if (!live) return;
        setPlaces(p);
        setLists(l);
      },
      () => live && setFailed(true),
    );
    return () => {
      live = false;
    };
  }, [api, city]);

  const [sectionRaw, detail] = hash.split("/");
  const canEdit = city?.role === "admin" || city?.role === "editor";
  const sections: Section[] = {
    admin: ["estadisticas", "sitios", "eventos", "datos", "propuestas", "personas", "equipo"],
    editor: ["estadisticas", "sitios", "eventos", "datos", "propuestas"],
    colaborador: ["sitios", "eventos", "datos", "propuestas"],
    lector: ["estadisticas", "sitios", "eventos"],
  }[city?.role ?? "lector"] as Section[];
  const section: Section = (sections as string[]).includes(sectionRaw) ? (sectionRaw as Section) : sections[0];
  const [pending, setPending] = useState(0);
  const [reloadKey, setReloadKey] = useState(0);
  useEffect(() => {
    if (!city || !sections.includes("propuestas")) return;
    let live = true;
    api.proposals(city.slug, "pending").then((l) => live && setPending(l.length), () => {});
    return () => {
      live = false;
    };
    // sections depende solo del rol, que ya va en city.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [api, city, reloadKey]);
  const refresh = () => {
    setReloadKey((k) => k + 1);
    if (city) api.places(city.slug).then(setPlaces, () => {});
  };
  const hoods = useMemo(() => new Map(lists?.neighborhoods.map((n) => [n.slug, n.name])), [lists]);

  function setDemoRole(r: StaffRole) {
    localStorage.setItem(KEY_ROLE, r);
    setRoleState(r);
    loadMe();
  }

  async function signOut() {
    const sb = await getSupabaseBrowser();
    await sb.auth.signOut();
    setMe(null);
  }

  const label: Record<Section, string> = {
    estadisticas: t.nav.stats,
    sitios: t.nav.places,
    eventos: t.nav.events,
    datos: t.nav.data,
    propuestas: t.nav.proposals,
    personas: t.nav.people,
    equipo: t.nav.team,
  };

  // --- Sin acceso todavía -------------------------------------------------
  if (me === undefined && !failed) return <Shell><Spinner label={t.loading} /></Shell>;
  if (failed && !places)
    return (
      <Shell>
        <Note tone="error">{t.error}</Note>
        <button type="button" className="btn-outline mt-4" onClick={() => location.reload()}>
          {t.retry}
        </button>
      </Shell>
    );
  if (me === null) return <Shell><Login /></Shell>;
  if (!city)
    return (
      <Shell>
        <Note tone="error">{t.login.noAccess}</Note>
        <button type="button" className="btn-outline mt-4" onClick={signOut}>
          {t.login.signOut}
        </button>
      </Shell>
    );

  // --- Contenido ----------------------------------------------------------
  let content: React.ReactNode;
  if (!places || !lists) content = <Spinner label={t.loading} />;
  else if (section === "estadisticas") content = <StatsView api={api} city={city} places={places} neighborhoods={hoods} today={today} />;
  else if (section === "sitios" || section === "eventos") {
    const events = section === "eventos";
    const isNew = detail === "nuevo";
    const original = isNew ? blankPlace(events ? "event" : "fixed") : places.find((p) => p.slug === detail);
    content = original ? (
      <PlaceEditor
        key={`${section}/${detail}`}
        api={api}
        city={city}
        lists={lists}
        original={original}
        isNew={isNew}
        canEdit={canEdit && (!isNew || canEdit)}
        onBack={() => go(section)}
        onSaved={(saved) => {
          setPlaces((ps) => [...(ps ?? []).filter((p) => p.slug !== saved.slug), saved].sort((a, b) => a.name.localeCompare(b.name, "es")));
          if (isNew) go(`${section}/${saved.slug}`);
        }}
      />
    ) : (
      <PlacesView
        places={places}
        events={events}
        neighborhoods={hoods}
        canEdit={canEdit}
        now={now}
        onOpen={(slug) => go(`${section}/${slug}`)}
        onNew={() => go(`${section}/nuevo`)}
      />
    );
  } else if (section === "datos") content = <DataView api={api} city={city} places={places} canEdit={canEdit} onImported={refresh} />;
  else if (section === "propuestas")
    content = <ProposalsView api={api} city={city} canEdit={canEdit} neighborhoods={hoods} lists={lists} onChanged={refresh} />;
  else if (section === "personas") content = <PeopleView api={api} />;
  else content = <TeamView api={api} cities={me!.cities} />;

  const navItem = (s: Section, mobile: boolean) => {
    const on = section === s;
    return (
      <li key={s} className={mobile ? "relative shrink-0" : "relative"}>
        <a
          href={`#${s}`}
          aria-current={on ? "page" : undefined}
          className={
            mobile
              ? `flex min-h-11 items-center gap-2 rounded-md px-3.5 text-[15px] font-bold whitespace-nowrap ${on ? "bg-marca-boton text-white" : "bg-white text-noche"}`
              : `flex min-h-12 items-center gap-3 rounded-md px-4 text-[16px] font-bold transition-colors duration-150 ${on ? "bg-marca-boton text-white" : "text-gris hover:bg-menta hover:text-noche"}`
          }
        >
          {!mobile && <Icon d={ICONS[s]} />}
          {label[s]}
          {s === "propuestas" && pending > 0 && canEdit && (
            <span className={`ml-auto rounded-full px-2 text-[13px] tabular-nums ${on ? "bg-white text-marca-texto" : "bg-aviso text-noche"}`}>
              <span className="sr-only">{t.proposals.count(pending)}: </span>
              <span aria-hidden="true">{pending}</span>
            </span>
          )}
        </a>
      </li>
    );
  };

  const rolePanel = (
    <div className="rounded-xl bg-menta p-4">
      {api.demo ? (
        <>
          <label htmlFor="rol-demo" className="text-[14px] font-bold text-marca-texto">
            {t.demoRole}
          </label>
          <select id="rol-demo" value={role} onChange={(e) => setDemoRole(e.target.value as StaffRole)} className={`${input} mt-1`}>
            {(["admin", "editor", "colaborador", "lector"] as const).map((r) => (
              <option key={r} value={r}>
                {t.roles[r]}
              </option>
            ))}
          </select>
        </>
      ) : (
        <>
          <p className="text-[14px] font-bold text-marca-texto">{t.roles[city.role]}</p>
          <p className="truncate text-[15px] text-noche">{me!.email}</p>
        </>
      )}
      <p className="mt-2 text-[14px] leading-snug text-gris">{t.roleHelp[city.role]}</p>
      {!api.demo && (
        <button type="button" onClick={signOut} className="mt-2 min-h-11 text-[15px] font-bold text-marca-texto underline underline-offset-4">
          {t.login.signOut}
        </button>
      )}
    </div>
  );

  const citySelect = me!.cities.length > 1 && (
    <div>
      <label htmlFor="ciudad" className="text-[14px] font-bold text-gris">
        {t.city}
      </label>
      <select
        id="ciudad"
        value={city.slug}
        onChange={(e) => {
          setPlaces(null);
          setCitySlug(e.target.value);
        }}
        className={`${input} mt-1`}
      >
        {me!.cities.map((c) => (
          <option key={c.slug} value={c.slug}>
            {c.name}
          </option>
        ))}
      </select>
    </div>
  );

  return (
    <>
      <a href="#contenido-gestion" onClick={(e) => (e.preventDefault(), document.getElementById("contenido-gestion")?.focus())} className="sr-only z-50 rounded-md bg-noche px-4 py-3 font-bold text-white focus:not-sr-only focus:fixed focus:top-3 focus:left-3">
        {t.skip}
      </a>
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col gap-6 overflow-y-auto border-r border-gris-claro bg-white px-5 py-6 lg:flex print:hidden">
        <div>
          <BrandLogo label="Mapin" className="h-12 w-auto" />
          <p className="mt-3 text-[14px] font-black tracking-wide text-marca-texto uppercase">
            {t.title} · {city.name}
          </p>
        </div>
        {citySelect}
        <nav aria-label={t.nav.label}>
          <ul className="space-y-2">{sections.map((s) => navItem(s, false))}</ul>
        </nav>
        <div className="mt-auto flex flex-col gap-3">
          {rolePanel}
          <button type="button" onClick={() => setLang(lang === "es" ? "en" : "es")} lang={lang === "es" ? "en" : "es"} title={t.langLabel} className="min-h-11 self-start rounded-md px-2 text-[15px] font-bold text-marca-texto hover:bg-menta">
            {t.lang}
          </button>
        </div>
      </aside>

      <header className="sticky top-0 z-20 border-b border-gris-claro bg-white lg:hidden print:hidden">
        <div className="flex items-center justify-between gap-3 px-5 pt-3">
          <div className="flex min-w-0 items-center gap-3">
            <BrandLogo label="Mapin" tagline={false} className="h-8 w-auto" />
            <span className="truncate text-[14px] font-black tracking-wide text-marca-texto uppercase">
              {t.title} · {city.name}
            </span>
          </div>
          <button type="button" onClick={() => setLang(lang === "es" ? "en" : "es")} lang={lang === "es" ? "en" : "es"} title={t.langLabel} className="min-h-11 shrink-0 rounded-md px-2 text-[15px] font-bold text-marca-texto">
            {t.lang}
          </button>
        </div>
        <nav aria-label={t.nav.label}>
          <ul className="flex gap-2 overflow-x-auto px-5 py-3">{sections.map((s) => navItem(s, true))}</ul>
        </nav>
      </header>

      <main id="contenido-gestion" tabIndex={-1} className="min-h-dvh bg-menta/50 px-5 py-6 outline-none lg:ml-64 lg:px-8 lg:py-8 print:ml-0 print:bg-white print:p-0">
        <div className="mx-auto flex max-w-6xl flex-col gap-5">
          {api.demo && (
            <div className="flex flex-col gap-2 rounded-md bg-aviso/25 px-4 py-3 sm:flex-row sm:items-center sm:justify-between print:hidden">
              <p className="text-[15px] font-bold text-noche">{t.demoBanner}</p>
              <button
                type="button"
                onClick={() => {
                  resetDemo();
                  location.reload();
                }}
                className="min-h-11 shrink-0 self-start rounded-md px-2 text-[15px] font-bold text-noche underline underline-offset-4 sm:self-auto"
              >
                {t.demoReset}
              </button>
            </div>
          )}
          <div className="lg:hidden print:hidden">{citySelect}</div>
          {content}
          <div className="lg:hidden print:hidden">{rolePanel}</div>
          <p className="text-[14px] text-gris print:hidden">{t.apiNote}</p>
        </div>
      </main>
    </>
  );
}

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center px-5 py-10">
      <BrandLogo label="Mapin" className="mb-8 h-12 w-auto self-start" />
      {children}
    </main>
  );
}

function Login() {
  const t = useGestionText();
  const l = t.login;
  const [email, setEmail] = useState("");
  const [state, setState] = useState<"idle" | "sending" | "sent" | "failed">("idle");
  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={async (e) => {
        e.preventDefault();
        setState("sending");
        const r = await requestMagicLink(email.trim(), "/gestion");
        setState(r.ok ? "sent" : "failed");
      }}
    >
      <h1 className="slab text-[32px] text-noche">{l.title}</h1>
      <p className="text-[16px] text-noche">{l.lead}</p>
      <label className="flex flex-col gap-1.5 text-[15px] font-bold text-noche">
        {l.email}
        <input type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} className={input} />
      </label>
      <button type="submit" className="btn-primary" disabled={state === "sending"}>
        {l.send}
      </button>
      <p role="status" className="text-[15px] font-bold">
        {state === "sent" ? <span className="text-marca-texto">{l.sent}</span> : state === "failed" ? <span className="text-error-texto">{l.failed}</span> : null}
      </p>
    </form>
  );
}
