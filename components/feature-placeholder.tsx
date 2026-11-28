import { NAV_ITEMS } from "@/lib/nav";

export function FeaturePlaceholder({ href }: { href: string }) {
  const item = NAV_ITEMS.find((n) => n.href === href);
  return (
    <div className="space-y-2">
      <h1 className="text-xl font-semibold">{item?.title}</h1>
      <p className="text-sm text-muted-foreground max-w-3xl">{item?.purpose}</p>
      <div className="mt-6 rounded-sm border border-dashed border-border p-6 text-sm text-muted-foreground">
        Being built today. Check back shortly.
      </div>
    </div>
  );
}
