import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ConsentPreferences } from "@/components/site/consent-preferences";
import { getDictionary } from "@/i18n";
import { hasLocale } from "@/i18n/config";
import { pageMetadata } from "@/i18n/metadata";

export async function generateMetadata({ params }: PageProps<"/[lang]/privacy">): Promise<Metadata> {
  const { lang } = await params;
  if (!hasLocale(lang)) return {};
  const t = getDictionary(lang);
  return pageMetadata(lang, "/privacy", t.meta.privacyTitle, t.meta.privacyDescription);
}

export default async function PrivacyPage({ params }: PageProps<"/[lang]/privacy">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const t = getDictionary(lang);
  return (
    <article className="mx-auto flex max-w-2xl flex-col gap-6 py-8">
      <header>
        <h1 className="text-4xl font-extrabold">{t.privacy.title}</h1>
        <p className="mt-2 text-sm text-muted">{t.privacy.updated}</p>
        <p className="mt-2 chip bg-sun">{t.common.draftNotice}</p>
      </header>
      {t.privacy.sections.map((s) => (
        <section key={s.title} className="flex flex-col gap-2">
          <h2 className="text-2xl font-extrabold">{s.title}</h2>
          {s.body.map((p) => (
            <p key={p} className="leading-relaxed">
              {p}
            </p>
          ))}
        </section>
      ))}
      <ConsentPreferences t={t.consent} />
    </article>
  );
}
