import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { LoginForm } from "@/components/site/login-form";
import { getDictionary } from "@/i18n";
import { hasLocale } from "@/i18n/config";
import { pageMetadata } from "@/i18n/metadata";

export async function generateMetadata({ params }: PageProps<"/[lang]/login">): Promise<Metadata> {
  const { lang } = await params;
  if (!hasLocale(lang)) return {};
  const t = getDictionary(lang);
  // El login no aporta nada en buscadores.
  return { ...pageMetadata(lang, "/login", t.meta.loginTitle, t.meta.loginDescription), robots: { index: false } };
}

export default async function LoginPage({ params }: PageProps<"/[lang]/login">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const t = getDictionary(lang);
  return (
    <div className="mx-auto flex max-w-md flex-col gap-4 px-5 py-10">
      <h1 className="display text-[clamp(2.4rem,9vw,3.5rem)]">{t.login.title}</h1>
      <Suspense fallback={<p className="text-lg">{t.login.lead}</p>}>
        <LoginForm lang={lang} t={t.login} />
      </Suspense>
    </div>
  );
}
