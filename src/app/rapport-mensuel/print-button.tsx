"use client";

export function PrintButton() {
  return (
    <button type="button" onClick={() => window.print()}
      className="inline-flex h-11 items-center rounded-full bg-[#0A0703] px-5 text-sm font-semibold text-white print:hidden">
      Enregistrer en PDF
    </button>
  );
}
