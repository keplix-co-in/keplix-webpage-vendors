/** WhatsApp link for a phone we may see in full. A masked phone (98xxxxxx12) gives no link. */
export const waLink = (phone: string | null | undefined, text: string) => {
  const d = (phone ?? "").replace(/\D/g, "");
  return d && !/x/i.test(phone ?? "") ? `https://wa.me/${d.length === 10 ? "91" + d : d}?text=${encodeURIComponent(text)}` : null;
};
