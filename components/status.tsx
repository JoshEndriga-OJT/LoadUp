import { STATUS_LABEL } from "@/lib/format";

const TONE: Record<keyof typeof STATUS_LABEL, string> = {
  AWAITING_PAYMENT: "text-amber-300 border-amber-300/40",
  PAID: "text-sky-300 border-sky-300/40",
  DELIVERING: "text-sky-300 border-sky-300/40",
  DELIVERED: "text-lime-300 border-lime-300/40",
  FAILED: "text-rose-300 border-rose-300/40",
  REFUNDED: "text-violet-300 border-violet-300/40",
};

export function Status({ value }: { value: keyof typeof STATUS_LABEL }) {
  return <span className={`inline-block rounded-full border px-2.5 py-0.5 text-xs font-semibold ${TONE[value]}`}>{STATUS_LABEL[value]}</span>;
}
