"use client";
import { useEffect, useState } from "react";
import { remaining } from "./publication";

export default function NewBadge({ date, sponsor, overlay = false }: {date?:string; sponsor?:boolean; overlay?:boolean}) {
  const [active, setActive] = useState<string>();
  useEffect(() => {
    let timer: number | undefined;
    function refresh() {
      window.clearTimeout(timer);
      const delay = remaining(date, Date.now());
      setActive(delay ? date : undefined);
      if (delay) timer = window.setTimeout(refresh, delay);
    }
    refresh();
    window.addEventListener("pageshow", refresh);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("pageshow", refresh);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [date]);
  if (sponsor) return <em className={overlay ? "spotlabel sponsored-overlay" : "spotlabel"}>★ Sponsorisé</em>;
  return date && active === date ? (
    <time dateTime={date} className={overlay ? "fresh overlay" : "fresh"}>Nouveau</time>
  ) : null;
}
