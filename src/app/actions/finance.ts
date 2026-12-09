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

function addInterval(date: Date, frequency: string, interval: number, anchorDay: number) {
  const next = new Date(date);
  if (frequency === "WEEKLY") { next.setUTCDate(next.getUTCDate() + 7 * interval); return next; }
  const monthOffset = frequency === "YEARLY" ? 12 * interval : interval;
  const target = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + monthOffset, 1));
  const lastDay = new Date(Date.UTC(target.getUTCFullYear(), target.getUTCMonth() + 1, 0)).getUTCDate();
  return new Date(Date.UTC(target.getUTCFullYear(), target.getUTCMonth(), Math.min(anchorDay, lastDay)));
}

export async function createRecurringRule(formData: FormData) {
  const userId = await ownerId();
  const parsed = z.object({
    description: z.string().trim().min(2).max(160),
    amount: z.string().regex(/^\d{1,12}(?:[.,]\d{1,2})?$/).transform(v=>v.replace(",",".")),
    type: z.enum(["INCOME","EXPENSE"]),
    frequency: z.enum(["WEEKLY","MONTHLY","YEARLY"]),
    interval: z.coerce.number().int().min(1).max(52),
    startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    endDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional().or(z.literal("")),
    categoryId: z.string().uuid().optional().or(z.literal("")),
  }).safeParse(Object.fromEntries(formData));
  if (!parsed.success || Number(parsed.data.amount)<=0) throw new Error("Confira os dados da recorrência.");
  const startDate = new Date(`${parsed.data.startDate}T12:00:00Z`);
  const endDate = parsed.data.endDate ? new Date(`${parsed.data.endDate}T12:00:00Z`) : null;
  if (endDate && endDate < startDate) throw new Error("A data final deve ser posterior ao início.");
  await prisma.recurringRule.create({data:{userId,description:parsed.data.description,amount:parsed.data.amount,type:parsed.data.type,frequency:parsed.data.frequency,interval:parsed.data.interval,startDate,nextDate:startDate,endDate,categoryId:parsed.data.categoryId||null}});
  revalidatePath("/recurring"); revalidatePath("/insights");
}

export async function setRecurringStatus(formData: FormData) {
  const userId=await ownerId();
  const id=z.string().uuid().parse(formData.get("id"));
  const status=z.enum(["ACTIVE","PAUSED","CANCELED"]).parse(formData.get("status"));
  await prisma.recurringRule.updateMany({where:{id,userId},data:{status}});
  revalidatePath("/recurring"); revalidatePath("/insights");
}

export async function generateDueOccurrences() {
  const userId=await ownerId();
  const today=new Date(); today.setUTCHours(0,0,0,0);
  const rules=await prisma.recurringRule.findMany({where:{userId,status:"ACTIVE",nextDate:{lte:today}}});
  let generated=0;
  for(const rule of rules){
    await prisma.$transaction(async tx=>{
      let scheduled=new Date(rule.nextDate); let count=0;
      while(scheduled<=today && (!rule.endDate || scheduled<=rule.endDate) && count<120){
        const occurrence=await tx.recurringOccurrence.create({data:{recurringRuleId:rule.id,scheduledDate:scheduled}});
        const transaction=await tx.transaction.create({data:{userId,categoryId:rule.categoryId,description:rule.description,amount:rule.amount,type:rule.type,status:"PENDING",date:scheduled}});
        await tx.recurringOccurrence.update({where:{id:occurrence.id},data:{transactionId:transaction.id}});
        generated++; count++;
        scheduled=addInterval(scheduled,rule.frequency,rule.interval,rule.startDate.getUTCDate());
      }
      const ended=Boolean(rule.endDate && scheduled>rule.endDate);
      await tx.recurringRule.update({where:{id:rule.id},data:{nextDate:scheduled,...(ended?{status:"ENDED"}:{})}});
    });
  }
  revalidatePath("/recurring"); revalidatePath("/transactions"); revalidatePath("/dashboard"); revalidatePath("/insights");
  void generated;
}

export async function saveMonthlyBudget(formData: FormData) {
  const userId=await ownerId();
  const parsed=z.object({sectorId:z.string().uuid(),month:z.coerce.number().int().min(1).max(12),year:z.coerce.number().int().min(2000).max(2200),amount:z.string().regex(/^\d{1,12}(?:[.,]\d{1,2})?$/).transform(v=>v.replace(",","."))}).safeParse(Object.fromEntries(formData));
  if(!parsed.success||Number(parsed.data.amount)<=0)throw new Error("Informe setor, período e valor de orçamento válidos.");
  const {sectorId,month,year,amount}=parsed.data;
  await prisma.monthlyBudget.upsert({where:{userId_sectorId_month_year:{userId,sectorId,month,year}},create:{userId,sectorId,month,year,amount},update:{amount}});
  revalidatePath("/budgets"); revalidatePath("/insights");
}
