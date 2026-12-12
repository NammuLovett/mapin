import { Bricolage_Grotesque, Gochi_Hand } from "next/font/google";

const bricolage = Bricolage_Grotesque({
  variable: "--font-bricolage",
  subsets: ["latin"],
  axes: ["wdth", "opsz"],
  display: "swap",
});
const gochi = Gochi_Hand({ variable: "--font-gochi", subsets: ["latin"], weight: "400", display: "swap" });

export const fontVariables = `${bricolage.variable} ${gochi.variable}`;
