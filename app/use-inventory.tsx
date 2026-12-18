"use client";
import { useEffect, useState } from "react";
import { items, shops } from "./demo";
import { demoSales, inventory, type Move } from "./stock";
import { createContext, useContext, type ReactNode } from "react";
import { useRouter } from "next/navigation";
type Entry = (typeof items)[number] & {
  photos?: string[];
  options?: ReturnType<typeof inventory>["options"];
};
export type Data = {
  realtime?: { url: string; key: string };
  items: Entry[];
  shops: typeof shops;
  sales: typeof demoSales;
  version: string;
};
const Context = createContext<Data>({
  items,
  shops,
  sales: demoSales,
  version: "",
});
export const useData = () => useContext(Context);
export function Provider({
  data,
  children,
}: {
  data: Data;
  children: ReactNode;
}) {
  const router = useRouter();
  useEffect(() => {
    if (!data.version) return;
    let active = true;
    async function check() {
      if (document.hidden || !navigator.onLine) return;
      try {
        const response = await fetch("/api/version", { cache: "no-store" });
        const version = await response.text();
        if (active && response.ok && version && version !== data.version)
          router.refresh();
      } catch {}
    }
    let disconnect = () => {};
    if (data.realtime) {
      const { url, key } = data.realtime;
      void import("@supabase/supabase-js")
        .then(({ createClient }) => {
          if (!active) return;
          const db = createClient(url, key, {
            auth: {
              persistSession: false,
              autoRefreshToken: false,
              detectSessionInUrl: false,
            },
          });
          const channel = db
            .channel("catalogue")
            .on(
              "postgres_changes",
              { event: "UPDATE", schema: "public", table: "version_catalogue" },
              () => {
                if (active && !document.hidden) router.refresh();
              },
            )
            .subscribe((state) => {
              if (state === "SUBSCRIBED") void check();
            });
          disconnect = () => {
            void db.removeChannel(channel);
          };
        })
        .catch(() => {});
    }
    const interval = setInterval(check, 15000);
    window.addEventListener("pageshow", check);
    window.addEventListener("online", check);
    document.addEventListener("visibilitychange", check);
    return () => {
      active = false;
      disconnect();
      clearInterval(interval);
      window.removeEventListener("pageshow", check);
      window.removeEventListener("online", check);
      document.removeEventListener("visibilitychange", check);
    };
  }, [router, data.version]);
  return <Context.Provider value={data}>{children}</Context.Provider>;
}
export function useInventory() {
  const { items, shops, sales: demoSales, version } = useData();
  const [logs, set] = useState<Record<number, Move[]>>({});
  useEffect(() => {
    if (version) return;
    const refresh = () => {
      const next: Record<number, Move[]> = {};
      for (const i of items)
        if (demoSales[i.id])
          try {
            const data = JSON.parse(
              localStorage.getItem(
                "moves:" + shops[i.shop].slug + ":" + i.id,
              ) || "[]",
            );
            inventory(demoSales[i.id], i.price, data);
            next[i.id] = data;
          } catch {}
      set(next);
    };
    refresh();
    window.addEventListener("storage", refresh);
    window.addEventListener("pageshow", refresh);
    return () => {
      window.removeEventListener("storage", refresh);
      window.removeEventListener("pageshow", refresh);
    };
  }, []);
  const [now, tick] = useState(0);
  useEffect(() => {
    let timer: number | undefined;
    function refresh() {
      clearTimeout(timer);
      const time = Date.now();
      tick(time);
      const next = Math.min(
        ...items
          .map((i) => Date.parse(i.promo?.fin || ""))
          .filter((t) => t > time),
      );
      if (Number.isFinite(next))
        timer = window.setTimeout(
          refresh,
          Math.min(2147483647, next - time + 5),
        );
    }
    refresh();
    document.addEventListener("visibilitychange", refresh);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [items]);
  return items.map((item) => {
    const i = {
      ...item,
      promo:
        item.status === "Disponible" && Date.parse(item.promo?.fin || "") > now
          ? item.promo
          : undefined,
    };
    const s = demoSales[i.id];
    if (!s) return { ...i, options: [] };
    const { options, status } = version
      ? { options: i.options || [], status: i.status }
      : inventory(s, i.price, logs[i.id]);
    const prices = options.filter((o) => o.free >= s.min).map((o) => o.price);
    return {
      ...i,
      status,
      options,
      price: prices.length ? Math.min(...prices) : i.price,
    };
  });
}
