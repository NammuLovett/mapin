/**
 * Hueco para el logo nuevo de Mapin. Nammu lo está eligiendo (propuestas en
 * /mnt/project-files/logo-mapin): cuando llegue, va en public/brand/ y se pinta aquí
 * con <img alt={label}>. Mientras tanto, el nombre en texto dentro de un marco
 * discontinuo para que se note que es provisional. Hereda el color del contexto.
 */
export function BrandLogo({ label, size = "md" }: { label: string; size?: "md" | "lg" }) {
  const box = size === "lg" ? "h-16 min-w-40 text-4xl" : "h-11 min-w-28 text-2xl";
  return (
    <span
      data-logo-slot
      className={`display inline-flex items-center justify-center rounded-xl border-2 border-dashed border-current/60 px-3 ${box}`}
    >
      <span className="sr-only">{label}</span>
      <span aria-hidden="true">Mapin</span>
    </span>
  );
}
