import { listCustomers } from "@/_data-access/customers";
import { listParts } from "@/_data-access/inventory";
import { listShopOptions } from "@/_data-access/shops";

import { OrderWizard } from "./order-wizard";

export const metadata = {
  title: "Nova Ordem de Serviço",
};

type Props = {
  searchParams: Promise<{ customerId?: string }>;
};

export default async function NewOrderPage({ searchParams }: Props) {
  const sp = await searchParams;
  const [result, parts, shops] = await Promise.all([
    listCustomers(1, 1000),
    listParts(),
    listShopOptions(),
  ]);
  const customers = result.customers;

  const preselectedCustomer = sp.customerId
    ? customers.find((c) => c.id === sp.customerId)
    : undefined;

  const defaultStep1 = preselectedCustomer
    ? {
        customerId: preselectedCustomer.id,
        customerName: preselectedCustomer.name,
        plate: preselectedCustomer.lastPlate ?? "",
        vehicleModel: preselectedCustomer.lastVehicle ?? "",
        mileage: 0,
      }
    : undefined;

  return (
    <OrderWizard
      shops={shops}
      customers={customers}
      parts={parts}
      defaultStep1={defaultStep1}
    />
  );
}
