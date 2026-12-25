import "server-only";

import { and, asc, desc, eq, gte, lte } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";

import { getShopScope, inShop } from "@/_data-access/shop-scope";
import { db } from "@/_db";
import { appointments, user, vehicles } from "@/_db/schema";

export type AppointmentRow = {
  id: string;
  customerId: string | null;
  vehicleId: string | null;
  mechanicId: string | null;
  customer: string | null;
  phone: string | null;
  vehicle: string | null;
  plate: string | null;
  mechanic: string | null;
  scheduledAt: Date;
  status: "scheduled" | "confirmed" | "completed" | "cancelled";
  serviceType: string | null;
  duration: number | null;
  notes: string | null;
};

export type MechanicOption = { id: string; name: string };

export type CustomerOption = {
  id: string;
  name: string;
  phone: string | null;
  vehicles: { id: string; label: string; plate: string }[];
};

export async function listAppointments(
  from?: Date,
  to?: Date,
): Promise<AppointmentRow[]> {
  const shopId = await getShopScope();
  const customer = alias(user, "customer");
  const mechanic = alias(user, "mechanic");

  const whereConditions = [inShop(appointments.shopId, shopId)];
  if (from) whereConditions.push(gte(appointments.scheduledAt, from));
  if (to) whereConditions.push(lte(appointments.scheduledAt, to));

  const rows = await db
    .select({
      id: appointments.id,
      customerId: appointments.customerId,
      vehicleId: appointments.vehicleId,
      mechanicId: appointments.mechanicId,
      scheduledAt: appointments.scheduledAt,
      status: appointments.status,
      serviceType: appointments.serviceType,
      duration: appointments.duration,
      notes: appointments.notes,
      customerName: customer.name,
      customerPhone: customer.phone,
      mechanicName: mechanic.name,
      vehicleMake: vehicles.make,
      vehicleModel: vehicles.model,
      vehiclePlate: vehicles.plate,
    })
    .from(appointments)
    .leftJoin(customer, eq(customer.id, appointments.customerId))
    .leftJoin(mechanic, eq(mechanic.id, appointments.mechanicId))
    .leftJoin(vehicles, eq(vehicles.id, appointments.vehicleId))
    .where(and(...whereConditions))
    .orderBy(desc(appointments.scheduledAt));

  return rows.map((row) => ({
    id: row.id,
    customerId: row.customerId,
    vehicleId: row.vehicleId,
    mechanicId: row.mechanicId,
    customer: row.customerName,
    phone: row.customerPhone,
    vehicle:
      row.vehicleMake && row.vehicleModel
        ? `${row.vehicleMake} ${row.vehicleModel}`
        : null,
    plate: row.vehiclePlate,
    mechanic: row.mechanicName,
    scheduledAt: row.scheduledAt,
    status: row.status,
    serviceType: row.serviceType,
    duration: row.duration,
    notes: row.notes,
  }));
}

export async function listMechanics(): Promise<MechanicOption[]> {
  const shopId = await getShopScope();
  return db
    .select({ id: user.id, name: user.name })
    .from(user)
    .where(and(inShop(user.shopId, shopId), eq(user.role, "mechanic")))
    .orderBy(user.name);
}

export async function listCustomerOptions(): Promise<CustomerOption[]> {
  const shopId = await getShopScope();
  const customers = await db
    .select({ id: user.id, name: user.name, phone: user.phone })
    .from(user)
    .where(and(inShop(user.shopId, shopId), eq(user.role, "customer")))
    .orderBy(user.name);

  const allVehicles = await db
    .select({
      id: vehicles.id,
      ownerId: vehicles.ownerId,
      make: vehicles.make,
      model: vehicles.model,
      plate: vehicles.plate,
    })
    .from(vehicles)
    .where(inShop(vehicles.shopId, shopId))
    .orderBy(asc(vehicles.make));

  const vehiclesByOwner = new Map<string, CustomerOption["vehicles"]>();
  for (const v of allVehicles) {
    if (!v.ownerId) continue;
    if (!vehiclesByOwner.has(v.ownerId)) vehiclesByOwner.set(v.ownerId, []);
    vehiclesByOwner.get(v.ownerId)!.push({
      id: v.id,
      label: `${v.make} ${v.model}`,
      plate: v.plate,
    });
  }

  return customers.map((c) => ({
    id: c.id,
    name: c.name,
    phone: c.phone,
    vehicles: vehiclesByOwner.get(c.id) ?? [],
  }));
}
