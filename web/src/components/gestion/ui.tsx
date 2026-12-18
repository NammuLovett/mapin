"use client";

import { useId } from "react";

/** Piezas comunes de la gestión, con los tokens de DESIGN.md. */

export const shadow = "shadow-[0_8px_24px_-12px_rgb(41_50_65/0.25)]";

export const chip = (on: boolean) =>
  `min-h-11 rounded-md px-3.5 text-[15px] font-bold whitespace-nowrap transition-colors duration-150 ${on ? "bg-marca-boton text-white" : "bg-white text-noche hover:bg-menta"}`;

export const input =
  "min-h-11 w-full rounded-md border-[1.5px] border-gris-claro bg-white px-3 text-[16px] text-noche placeholder:text-gris focus:border-marca-boton focus:outline-none disabled:bg-gris-claro/50 disabled:text-gris";

export function Card({ title, lead, children, id, className = "", action }: { title?: string; lead?: string; children: React.ReactNode; id?: string; className?: string; action?: React.ReactNode }) {
  const auto = useId();
  const hid = id ?? auto;
  return (
    <section aria-labelledby={title ? hid : undefined} className={`min-w-0 break-inside-avoid rounded-[18px] bg-white p-5 text-noche ${shadow} print:shadow-none print:ring-1 print:ring-gris-claro ${className}`}>
      {(title || action) && (
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            {title && (
              <h2 id={hid} className="text-[21px] font-black">
                {title}
              </h2>
            )}
            {lead && <p className="mt-1 text-[15px] text-gris">{lead}</p>}
          </div>
          {action}
        </div>
      )}
      <div className={title ? "mt-4" : ""}>{children}</div>
    </section>
  );
}

export function Kpi({ label, value, note }: { label: string; value: string; note?: string }) {
  return (
    <div className={`rounded-[18px] bg-white p-4 ${shadow} print:shadow-none print:ring-1 print:ring-gris-claro`}>
      <dt className="text-[14px] font-bold text-gris">{label}</dt>
      <dd className="slab mt-1 text-[30px] text-noche tabular-nums">{value}</dd>
      {note && <dd className="text-[14px] text-gris">{note}</dd>}
    </div>
  );
}

export function Field({
  label,
  help,
  children,
  counter,
}: {
  label: string;
  help?: string;
  counter?: string;
  children: (id: string, describedBy: string | undefined) => React.ReactNode;
}) {
  const id = useId();
  const helpId = help ? `${id}-ayuda` : undefined;
  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <div className="flex items-baseline justify-between gap-3">
        <label htmlFor={id} className="text-[15px] font-bold text-noche">
          {label}
        </label>
        {counter && <span className="text-[14px] text-gris tabular-nums">{counter}</span>}
      </div>
      {children(id, helpId)}
      {help && (
        <p id={helpId} className="text-[14px] text-gris">
          {help}
        </p>
      )}
    </div>
  );
}

export function Note({ tone = "aviso", children }: { tone?: "aviso" | "info" | "error" | "ok"; children: React.ReactNode }) {
  const cls = {
    aviso: "bg-aviso/25 text-noche",
    info: "bg-white text-noche ring-1 ring-gris-claro",
    error: "bg-error-fondo text-error-texto",
    ok: "bg-menta text-marca-texto",
  }[tone];
  return <p className={`rounded-md px-3 py-2 text-[15px] font-bold ${cls}`}>{children}</p>;
}

export function Spinner({ label }: { label: string }) {
  return (
    <p role="status" className="flex items-center gap-2 py-10 text-[16px] font-bold text-gris">
      <span className="size-4 animate-spin rounded-full border-2 border-marca border-t-transparent motion-reduce:animate-none" aria-hidden="true" />
      {label}
    </p>
  );
}

export function download(name: string, content: string, type = "text/csv;charset=utf-8") {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

const STATUS_CLS: Record<string, string> = {
  published: "bg-menta text-marca-texto",
  pending: "bg-gris-claro text-noche",
  review: "bg-aviso/30 text-noche",
  stale: "bg-error-fondo text-error-texto",
  archived: "bg-gris-claro text-gris",
};

export function StatusPill({ status, label }: { status: string; label: string }) {
  return <span className={`inline-flex rounded-full px-2.5 py-0.5 text-[14px] font-bold whitespace-nowrap ${STATUS_CLS[status] ?? STATUS_CLS.pending}`}>{label}</span>;
}
