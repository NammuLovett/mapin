import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getDictionary } from "@/i18n";
import { hasLocale, owner } from "@/i18n/config";
import { pageMetadata } from "@/i18n/metadata";

export async function generateMetadata({ params }: PageProps<"/[lang]/legal">): Promise<Metadata> {
  const { lang } = await params;
  if (!hasLocale(lang)) return {};
  const t = getDictionary(lang);
  return pageMetadata(lang, "/legal", t.meta.legalTitle, t.meta.legalDescription);
}

export default async function LegalPage({ params }: PageProps<"/[lang]/legal">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const t = getDictionary(lang);
  const rows = [
    [t.legal.ownerLabel, owner.name],
    [t.legal.taxIdLabel, owner.taxId],
    [t.legal.addressLabel, owner.address],
    [t.legal.emailLabel, owner.email],
  ];
  return (
    <article className="mx-auto flex max-w-2xl flex-col gap-6 py-8">
      <header>
        <h1 className="text-4xl font-extrabold">{t.legal.title}</h1>
        <p className="mt-2 chip bg-sun">{t.common.draftNotice}</p>
      </header>
      <p>{t.legal.intro}</p>
      <dl className="card grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 p-5">
        {rows.map(([k, v]) => (
          <div key={k} className="contents">
            <dt className="font-bold">{k}</dt>
            <dd>{v}</dd>
          </div>
        ))}
      </dl>
      <section className="flex flex-col gap-2">
        <h2 className="text-2xl font-extrabold">{t.legal.usageTitle}</h2>
        <p>{t.legal.usage}</p>
      </section>
    </article>
  );
}
