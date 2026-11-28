import { NAV_ITEMS } from "@/lib/nav";

export function FeaturePlaceholder({ href }: { href: string }) {
  const item = NAV_ITEMS.find((n) => n.href === href);
  return (
    <div className="space-y-2">
      <h1 className="text-2xl font-semibold tracking-[-0.015em]">{item?.title}</h1>
      <p className="text-sm text-muted-foreground max-w-3xl">{item?.purpose}</p>
      <div className="mt-6 glass glass-edge rounded-2xl p-6 text-sm text-muted-foreground">
        Being built today. Check back shortly.
      </div>
    </div>
  );
}
