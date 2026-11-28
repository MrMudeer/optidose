import Link from "next/link";
import { NAV_ITEMS } from "@/lib/nav";

export default function Home() {
  return (
    <div className="space-y-6">
      <section className="space-y-2 max-w-3xl">
        <h1 className="text-xl font-semibold">Right demulsifier dose, right product, for every injection point</h1>
        <p className="text-sm text-muted-foreground">
          Oil fields inject demulsifier chemicals to separate water and salt from crude. Too little and the oil fails its
          quality spec; too much wastes money and can make separation worse. OPTIDOSE uses lab results only (no sensors)
          to find the lowest dose and the cheapest product that still keep the oil in spec
          (water &amp; sediment, BS&amp;W &lt; 0.5 %, and salt &lt; 10 PTB).
        </p>
      </section>

      <section className="grid gap-4 sm:grid-cols-2">
        {NAV_ITEMS.map((item, i) => (
          <Link
            key={item.href}
            href={item.href}
            className="group block rounded-sm border border-border bg-card p-4 hover:border-primary transition-colors"
          >
            <div className="font-mono text-xs text-muted-foreground uppercase tracking-[0.06em]">
              {i < 3 ? `Feature ${i + 1}` : "AI feature"}
            </div>
            <div className="mt-1 font-semibold group-hover:text-primary">{item.title}</div>
            <p className="mt-2 text-sm text-muted-foreground">{item.purpose}</p>
          </Link>
        ))}
      </section>
    </div>
  );
}
