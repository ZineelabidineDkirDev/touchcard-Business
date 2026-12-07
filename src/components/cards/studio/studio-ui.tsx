import type { ReactNode } from "react";
import { StudioIcon, type StudioIconName } from "@/components/cards/studio/studio-icons";

export const studioInput = "mt-1 w-full rounded-[14px] border-[1.5px] border-[#E2E0D8] bg-white px-3.5 py-2.5 text-sm";

export function PanelHeading({ icon, title, hint }: { icon: StudioIconName; title: string; hint: string }) {
  return (
    <div className="flex items-start gap-3">
      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[14px] bg-[#D7FF08] text-[#0A0703]"><StudioIcon name={icon} /></span>
      <div><h3 className="text-[19px] font-semibold tracking-[-0.02em] text-[#0A0703]">{title}</h3><p className="mt-0.5 text-sm leading-5 text-[#6F6B63]">{hint}</p></div>
    </div>
  );
}

export function StudioCard({ title, hint, children }: { title?: string; hint?: string; children: ReactNode }) {
  return (
    <div className="rounded-[22px] border border-[#ECEBE6] bg-[#FAFAF7] p-4 sm:p-5">
      {title && <div className="mb-4"><h4 className="text-[15px] font-semibold text-[#0A0703]">{title}</h4>{hint && <p className="mt-1 text-[13px] leading-5 text-[#6F6B63]">{hint}</p>}</div>}
      {children}
    </div>
  );
}

export const studioFormId = (cardId: string) => `studio-form-${cardId}`;
export const studioVisibilityFormId = (cardId: string) => `studio-vis-${cardId}`;
