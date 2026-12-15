import { callablePhone } from "./phone";
/** WhatsApp link for a phone we may see in full. A masked phone (98xxxxxx12) gives no link. */
export const waLink = (phone: string | null | undefined, text: string) => {
  const d = callablePhone(phone);
  return d ? `https://wa.me/${d.length === 10 ? "91" + d : d}?text=${encodeURIComponent(text)}` : null;
};
