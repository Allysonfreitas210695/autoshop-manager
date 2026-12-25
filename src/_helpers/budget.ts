type Decision = { approved: boolean; clientDecidedAt: Date | null };

export type ItemStatus = "approved" | "pending" | "declined";

export function itemStatus(item: Decision): ItemStatus {
  if (item.approved) return "approved";
  return item.clientDecidedAt ? "declined" : "pending";
}

export const ITEM_STATUS_LABEL: Record<ItemStatus, string> = {
  approved: "Aprovado",
  pending: "Pendente",
  declined: "Recusado pelo cliente",
};
