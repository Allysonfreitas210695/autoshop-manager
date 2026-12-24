import { listCustomers } from "@/_data-access/customers";

import { CustomersClient } from "./customers-client";

export const metadata = { title: "Clientes" };

type Props = { searchParams: Promise<{ page?: string; q?: string }> };

export default async function CustomersPage({ searchParams }: Props) {
  const { page: pageParam, q = "" } = await searchParams;
  const page = Math.max(1, parseInt(pageParam ?? "1", 10) || 1);
  const result = await listCustomers(page, 20, q);
  return <CustomersClient result={result} query={q} />;
}
