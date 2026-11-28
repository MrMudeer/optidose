import Link from "next/link";
import { NAV_ITEMS } from "@/lib/nav";

export default function Home() {
  return (
    <div className="space-y-10">
      <section className="space-y-3 max-w-3xl">
        <h1 className="text-2xl font-semibold tracking-[-0.015em]">
          Right demulsifier dose, right product, for every injection point
        </h1>
        <p className="text-sm leading-[22px] text-muted-foreground">
          Oil fields inject demulsifier chemicals to separate water and salt from crude. Too little and the oil fails its
          quality spec; too much wastes money and can make separation worse. OPTIDOSE uses lab results only (no sensors)
          to find the lowest dose and the cheapest product that still keep the oil in spec: water and sediment
          (BS&amp;W) below 0.5 % and salt below 10 PTB.
        </p>
      </section>

      <section className="grid gap-6 sm:grid-cols-2">
        {NAV_ITEMS.map((item, i) => (
          <Link
            key={item.href}
            href={item.href}
            className="group block rounded-xl bg-card p-6 transition-colors duration-150 ease-out hover:bg-surface-raised focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            <div className="text-xs text-muted-foreground">{i < 3 ? `Feature ${i + 1}` : "AI feature"}</div>
            <div className="mt-1 text-[15px] font-semibold group-hover:text-primary-hover">{item.title}</div>
            <p className="mt-2 text-sm leading-[22px] text-muted-foreground">{item.purpose}</p>
          </Link>
        ))}
      </section>
    </div>
  );
}
