export function contactNumber() {
  const local = (process.env.NEXT_PUBLIC_WHATSAPP || "")
    .replace(/[\s().-]/g, "")
    .replace(/^(?:\+221|00221|221)/, "");
  return /^7\d{8}$/.test(local) ? "221" + local : "";
}
