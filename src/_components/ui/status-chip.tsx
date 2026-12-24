import { cva, type VariantProps } from "class-variance-authority";

import { cn } from "@/_lib/utils";

const statusChipVariants = cva(
  "inline-flex w-fit items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-0.5 font-mono text-label-sm font-bold uppercase tracking-wider text-on-surface before:size-2 before:rounded-full",
  {
    variants: {
      status: {
        pending:
          "border-status-pending/50 bg-status-pending/20 before:bg-status-pending",
        in_progress:
          "border-status-progress/50 bg-status-progress/20 before:bg-status-progress",
        completed:
          "border-status-completed/50 bg-status-completed/20 before:bg-status-completed",
        delayed:
          "border-status-delayed/50 bg-status-delayed/20 before:bg-status-delayed",
      },
    },
    defaultVariants: {
      status: "pending",
    },
  },
);

export const STATUS_LABELS: Record<
  NonNullable<VariantProps<typeof statusChipVariants>["status"]>,
  string
> = {
  pending: "Pendente",
  in_progress: "Em Progresso",
  completed: "Concluído",
  delayed: "Atrasado",
};

type StatusChipProps = React.HTMLAttributes<HTMLSpanElement> &
  VariantProps<typeof statusChipVariants> & {
    label?: string;
  };

export function StatusChip({
  status,
  label,
  className,
  ...props
}: StatusChipProps) {
  return (
    <span className={cn(statusChipVariants({ status }), className)} {...props}>
      {label ?? STATUS_LABELS[status ?? "pending"]}
    </span>
  );
}
