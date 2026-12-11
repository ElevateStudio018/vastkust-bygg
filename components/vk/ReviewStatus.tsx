"use client";
// The line under the reviews that says when they were last fetched from Google and ServiceFinder and when the next
// fetch is. Worked out in the visitor's browser from the build schedule, so it is right whatever time the page was built.
import { useEffect, useState } from "react";
import { REVIEW_CHECK_HOURS_UTC, REVIEW_CHECK_MINUTE } from "@/lib/site/reviews.ts";

const ZONE = "Europe/Stockholm";
const HOUR = 3_600_000;
/** A fetch takes a few minutes and GitHub sometimes starts it late: a slot counts as done this long after it. */
const GRACE = HOUR / 2;

function slots(now: number): { last: Date; next: Date } {
  const times: number[] = [];
  const today = new Date(now);
  for (let day = -1; day <= 1; day++) {
    for (const hour of REVIEW_CHECK_HOURS_UTC) {
      times.push(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate() + day, hour, REVIEW_CHECK_MINUTE));
    }
  }
  times.sort((a, b) => a - b);
  const last = times.filter((t) => t + GRACE <= now).pop()!;
  const next = times.find((t) => t > last)!;
  return { last: new Date(last), next: new Date(next) };
}

const dayKey = (date: Date) => date.toLocaleDateString("sv-SE", { timeZone: ZONE });

/** "idag kl. 13.23", "igår kl. 19.23", "i morgon kl. 01.23" */
function when(date: Date, now: number): string {
  const time = date.toLocaleTimeString("sv-SE", { timeZone: ZONE, hour: "2-digit", minute: "2-digit" }).replace(":", ".");
  const key = dayKey(date);
  const day =
    key === dayKey(new Date(now)) ? "idag" : key === dayKey(new Date(now - 24 * HOUR)) ? "igår" : key === dayKey(new Date(now + 24 * HOUR)) ? "i morgon" : date.toLocaleDateString("sv-SE", { timeZone: ZONE, day: "numeric", month: "long" });
  return `${day} kl. ${time}`;
}

export function ReviewStatus({ className = "rev-status" }: { className?: string } = {}) {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    setNow(Date.now());
    const timer = setInterval(() => setNow(Date.now()), 60_000);
    return () => clearInterval(timer);
  }, []);

  if (now === null) {
    return <p className={className}>Nya omdömen från Google och ServiceFinder läggs in automatiskt, fyra gånger om dygnet.</p>;
  }
  const { last, next } = slots(now);
  return (
    <p className={className}>
      {`Alla senaste omdömen från Google och ServiceFinder lades in ${when(last, now)}. Nästa automatiska sökning efter nya omdömen: ${when(next, now)}.`}
    </p>
  );
}
