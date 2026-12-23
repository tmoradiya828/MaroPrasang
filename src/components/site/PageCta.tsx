import Link from "next/link";
import { DICTS, type Lang } from "@/lib/i18n";

/** Closing call-to-action band shared by the home page and every standalone marketing page. */
export default function PageCta({ lang }: { lang: Lang }) {
  const { band } = DICTS[lang].home;
  return (
    <section className="page-cta">
      <div className="container center">
        <h2>{band.title}</h2>
        <p>{band.lead}</p>
        <Link href="/register" className="btn btn-gold btn-lg">
          {band.cta}
        </Link>
      </div>
    </section>
  );
}
