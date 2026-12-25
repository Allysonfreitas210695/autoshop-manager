import type { Metadata } from "next";
import { redirect } from "next/navigation";

export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

import { Header } from "@/_components/shared/header";
import { Sidebar } from "@/_components/shared/sidebar";
import { getNotifications } from "@/_data-access/dashboard";
import { getShopScope } from "@/_data-access/shop-scope";
import { listShopOptions } from "@/_data-access/shops";
import { isStaff } from "@/_lib/roles";
import { getSession } from "@/_lib/session";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getSession();

  if (!session) {
    redirect("/login");
  }

  if (!isStaff(session.user.role)) {
    redirect("/sem-acesso");
  }

  const isAdmin = session.user.role === "admin";
  const [notifications, activeShopId, allShops] = await Promise.all([
    getNotifications(),
    getShopScope(),
    listShopOptions(),
  ]);
  const shops = isAdmin
    ? allShops
    : allShops.filter((shop) => shop.id === activeShopId);

  return (
    <div className="bg-surface min-h-screen">
      <Sidebar isAdmin={isAdmin} />
      <div className="flex min-h-screen flex-col lg:ml-64 print:ml-0">
        <Header
          isAdmin={isAdmin}
          shops={shops}
          activeShopId={activeShopId}
          user={{
            name: session.user.name,
            email: session.user.email,
            image: session.user.image,
          }}
          notifications={notifications}
        />
        <main className="flex-1 p-4 md:p-6 print:p-0">{children}</main>
      </div>
    </div>
  );
}
