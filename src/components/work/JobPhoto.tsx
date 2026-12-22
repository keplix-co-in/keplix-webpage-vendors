"use client";
import { useT } from "@/lib/i18n";

/** One saved job photo. The server deletes photos some time after the car is handed over and sends "expired" in their place. */
export function JobPhoto({ src, alt, className }: { src: string; alt: string; className: string }) {
  const tr = useT();
  if (src === "expired") return <span role="img" aria-label={`${alt}: ${tr("Photo expired")}`} className={`flex items-center justify-center bg-[#f2efe8] p-2 text-center text-xs text-muted ${className}`}>{tr("Photo expired")}</span>;
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={src} alt={alt} className={className} />;
}
