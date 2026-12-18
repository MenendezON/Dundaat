const week = 7 * 24 * 60 * 60 * 1000;
export function remaining(date: string | undefined, now: number) {
  const age = now - Date.parse(date ?? "");
  return age >= 0 && age < week ? week - age : 0;
}
