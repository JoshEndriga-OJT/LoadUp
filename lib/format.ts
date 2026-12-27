export const peso = (centavos: number) =>
  new Intl.NumberFormat("en-PH", { style: "currency", currency: "PHP" }).format(centavos / 100);

export const dateTime = (d: Date) =>
  new Intl.DateTimeFormat("en-PH", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Manila" }).format(d);

export function maskEmail(email: string) {
  const [name, domain] = email.split("@");
  return `${name.slice(0, 1)}***@${domain}`;
}

export const maskId = (id: string) => (id.length <= 4 ? "****" : `${"*".repeat(id.length - 4)}${id.slice(-4)}`);

export const STATUS_LABEL = {
  AWAITING_PAYMENT: "Awaiting payment",
  PAID: "Paid",
  DELIVERING: "Delivering",
  DELIVERED: "Delivered",
  FAILED: "Delivery failed",
  REFUNDED: "Refunded",
} as const;

export const PAYMENT_METHODS = ["E-wallet", "Bank card", "Online banking"] as const;
