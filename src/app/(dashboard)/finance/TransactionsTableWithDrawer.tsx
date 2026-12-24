"use client";

import { useState } from "react";

import { DataTable } from "@/_components/ui/data-table";
import type { Transaction } from "@/_data-access/finance";

import { EditTransactionDrawer } from "./EditTransactionDrawer";
import { transactionColumns } from "./transaction-columns";

type Props = {
  transactions: Transaction[];
};

export function TransactionsTableWithDrawer({ transactions }: Props) {
  const [editTarget, setEditTarget] = useState<Transaction | null>(null);

  return (
    <>
      <DataTable
        columns={transactionColumns}
        data={transactions}
        getRowId={(row) => row.id}
        emptyMessage="Nenhuma transação encontrada."
        onRowClick={(row) => setEditTarget(row)}
      />
      <EditTransactionDrawer
        open={editTarget !== null}
        onClose={() => setEditTarget(null)}
        transaction={editTarget}
      />
    </>
  );
}
