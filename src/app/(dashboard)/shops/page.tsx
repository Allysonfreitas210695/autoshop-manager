import { redirect } from "next/navigation";

import { listAllMechanics, listShops } from "@/_data-access/shops";
import { getSession } from "@/_lib/session";

import { ShopsClient } from "./_components/ShopsClient";

export const metadata = { title: "Oficinas" };

export default async function ShopsPage() {
  const session = await getSession();
  if (session?.user.role !== "admin") redirect("/");

  const [shops, mechanics] = await Promise.all([
    listShops(),
    listAllMechanics(),
  ]);
  return <ShopsClient shops={shops} mechanics={mechanics} />;
}
