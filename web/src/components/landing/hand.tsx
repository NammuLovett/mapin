/**
 * Detalles dibujados a mano, como las notas de los mapas USE-IT: flechas, subrayados y notas.
 * Decorativos (aria-hidden); el texto de las notas también está en el contenido normal o no es necesario.
 */

/** Flecha curva hacia abajo y a la derecha. */
export function HandArrow({ className = "", delay = "0.8s" }: { className?: string; delay?: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 120 90" fill="none" className={className} style={{ "--d": delay } as React.CSSProperties}>
      <path className="trazo" pathLength={1} d="M8 10 C 40 4, 86 18, 92 64" stroke="currentColor" strokeWidth="4" strokeLinecap="round" />
      <path className="trazo" pathLength={1} d="M76 54 L 93 70 L 106 50" stroke="currentColor" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" style={{ "--d": `calc(${delay} + 0.7s)` } as React.CSSProperties} />
    </svg>
  );
}

/** Subrayado ondulado. */
export function HandUnderline({ className = "", delay = "0.3s" }: { className?: string; delay?: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 300 20" preserveAspectRatio="none" fill="none" className={className} style={{ "--d": delay } as React.CSSProperties}>
      <path className="trazo" pathLength={1} d="M4 14 C 50 4, 90 18, 150 10 S 250 4, 296 12" stroke="currentColor" strokeWidth="5" strokeLinecap="round" />
    </svg>
  );
}

/** Nota manuscrita ladeada. */
export function HandNote({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return (
    <span aria-hidden="true" className={`font-nota inline-block text-[26px] leading-none ${className}`}>
      {children}
    </span>
  );
}
