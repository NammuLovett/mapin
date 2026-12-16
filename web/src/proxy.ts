import { NextResponse, type NextRequest } from "next/server";

/** La portada "/" lleva a /es o /en según el idioma del navegador (español por defecto). */
export function proxy(request: NextRequest) {
  const accept = request.headers.get("accept-language") ?? "";
  const prefersEnglish = /^\s*en\b/i.test(accept) || (!/\bes\b/i.test(accept) && /\ben\b/i.test(accept));
  const url = request.nextUrl.clone();
  url.pathname = prefersEnglish ? "/en" : "/es";
  return NextResponse.redirect(url, 307);
}

export const config = { matcher: "/" };
