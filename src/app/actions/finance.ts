"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { createServerSupabaseClient } from "@/lib/supabase/server";

async function ownerId() {
  const supabase = await createServerSupabaseClient();
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error || !user) throw new Error("Sua sessão expirou. Entre novamente.");
  return user.id;
}

const transactionInput = z.object({
  description: z.string().trim().min(2).max(160),
  amount: z.string().regex(/^\d{1,12}(?:[.,]\d{1,2})?$/).transform((v) => v.replace(",", ".")),
  type: z.enum(["INCOME", "EXPENSE"]),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  status: z.enum(["PAID", "PENDING"]),
  categoryId: z.string().uuid().optional().or(z.literal("")),
});

export async function createTransaction(formData: FormData) {
  const userId = await ownerId();
  const parsed = transactionInput.safeParse(Object.fromEntries(formData));
  if (!parsed.success) throw new Error("Confira os dados do lançamento.");
  const amount = Number(parsed.data.amount);
  if (!Number.isFinite(amount) || amount <= 0) throw new Error("O valor precisa ser maior que zero.");
  await prisma.transaction.create({ data: {
    userId, description: parsed.data.description, amount: parsed.data.amount,
    type: parsed.data.type, status: parsed.data.status,
    date: new Date(`${parsed.data.date}T12:00:00.000Z`),
    categoryId: parsed.data.categoryId || null,
  } });
  revalidatePath("/dashboard");
  revalidatePath("/transactions");
}

export async function saveOpeningBalance(formData: FormData) {
  const userId = await ownerId();
  const value = z.string().regex(/^-?\d{1,12}(?:[.,]\d{1,2})?$/).safeParse(formData.get("openingBalance"));
  const date = z.string().regex(/^\d{4}-\d{2}-\d{2}$/).safeParse(formData.get("openingBalanceDate"));
  if (!value.success || !date.success) throw new Error("Informe um saldo e uma data válidos.");
  await prisma.userProfile.update({ where: { id: userId }, data: {
    openingBalance: value.data.replace(",", "."),
    openingBalanceDate: new Date(`${date.data}T12:00:00.000Z`),
  } });
  revalidatePath("/dashboard");
  revalidatePath("/settings");
}

export async function createSector(formData: FormData) {
  const userId = await ownerId();
  const name = z.string().trim().min(2).max(80).safeParse(formData.get("name"));
  if (!name.success) throw new Error("Informe um nome de setor válido.");
  await prisma.sector.create({ data: { userId, name: name.data } });
  revalidatePath("/sectors");
  revalidatePath("/transactions");
}

export async function createCategory(formData: FormData) {
  const userId = await ownerId();
  const parsed = z.object({ name: z.string().trim().min(2).max(80), sectorId: z.string().uuid().optional().or(z.literal("")) }).safeParse(Object.fromEntries(formData));
  if (!parsed.success) throw new Error("Confira o nome e o setor da categoria.");
  await prisma.category.create({ data: { userId, name: parsed.data.name, sectorId: parsed.data.sectorId || null } });
  revalidatePath("/sectors");
  revalidatePath("/transactions");
}

export async function cancelTransaction(formData: FormData) {
  const userId = await ownerId();
  const id = z.string().uuid().parse(formData.get("id"));
  await prisma.transaction.updateMany({ where: { id, userId }, data: { status: "CANCELED" } });
  revalidatePath("/dashboard");
  revalidatePath("/transactions");
}
