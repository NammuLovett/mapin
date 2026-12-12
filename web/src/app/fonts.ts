import { Lato } from "next/font/google";

// Guía de estilo de Mapin (Figma): una sola familia, Lato, en 400, 700 y 900.
const lato = Lato({
  variable: "--font-lato",
  subsets: ["latin"],
  weight: ["400", "700", "900"],
  style: ["normal", "italic"],
  display: "swap",
});

export const fontVariables = lato.variable;
