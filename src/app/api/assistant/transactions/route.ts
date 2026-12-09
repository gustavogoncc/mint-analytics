import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { createServerSupabaseClient } from "@/lib/supabase/server";

const normalize=(text:string)=>text.toLocaleLowerCase("pt-BR").normalize("NFD").replace(/[\u0300-\u036f]/g,"");
const todayLocal=()=>{
  const parts=new Intl.DateTimeFormat("en-CA",{timeZone:"America/Recife",year:"numeric",month:"2-digit",day:"2-digit"}).formatToParts(new Date());
  const part=(type:string)=>parts.find(p=>p.type===type)?.value??"";
  return new Date(`${part("year")}-${part("month")}-${part("day")}T12:00:00.000Z`);
};
function dateFromPrompt(text:string){
  const base=todayLocal(),q=normalize(text);
  if(/\banteontem\b/.test(q))base.setUTCDate(base.getUTCDate()-2);
  else if(/\bontem\b/.test(q))base.setUTCDate(base.getUTCDate()-1);
  const exact=q.match(/\b(\d{1,2})[/-](\d{1,2})(?:[/-](\d{4}))?\b/);
  if(exact){const year=Number(exact[3]??base.getUTCFullYear());const date=new Date(Date.UTC(year,Number(exact[2])-1,Number(exact[1]),12));if(date.getUTCDate()===Number(exact[1])&&date.getUTCMonth()===Number(exact[2])-1)return date;}
  const iso=q.match(/\b(\d{4})-(\d{2})-(\d{2})\b/);
  if(iso)return new Date(`${iso[0]}T12:00:00.000Z`);
  return base;
}
function parseAmount(text:string){
  const match=text.match(/(?:r\$\s*)?(\d{1,3}(?:\.\d{3})*(?:,\d{1,2})?|\d+(?:[,.]\d{1,2})?)(?:\s*(?:reais|real|brl))?/i);
  if(!match)return "";
  const raw=match[1];
  return raw.includes(",")?raw.replace(/\./g,"").replace(",","."):raw;
}
function parseClassification(text:string){
  const q=normalize(text);
  const sectorMatch=q.match(/\bsetor\s+(?:de\s+|chamado\s+)?(.+?)(?=\s+(?:e\s+)?categoria\b|[,;.]|$)/);
  const categoryMatch=q.match(/\bcategoria\s+(?:de\s+|chamada\s+)?(.+?)(?=\s+(?:no\s+)?setor\b|[,;.]|$)/);
  let sectorName=sectorMatch?.[1]?.trim()??"";let categoryName=categoryMatch?.[1]?.trim()??"";
  const presets:[RegExp,string,string][]=[
    [/\b(almoco|jantar|restaurante|lanche|ifood|delivery)\b/,"Alimentação","Restaurantes"],
    [/\b(mercado|supermercado|mercearia)\b/,"Alimentação","Mercado"],
    [/\b(uber|taxi|onibus|metro)\b/,"Transporte","Aplicativo e transporte"],
    [/\b(combustivel|gasolina|etanol)\b/,"Transporte","Combustível"],
    [/\b(aluguel|condominio|energia|luz|agua|internet)\b/,"Moradia","Moradia e contas"],
    [/\b(farmacia|medico|consulta|hospital|saude)\b/,"Saúde","Saúde"],
    [/\b(salario|pagamento|holerite)\b/,"Renda","Salário"],
  ];
  if(!sectorName||!categoryName){const preset=presets.find(([pattern])=>pattern.test(q));if(preset){sectorName ||= preset[1];categoryName ||= preset[2];}}
  const clean=(value:string)=>value.replace(/\b(e|no|na|do|da|de|em|para|por)\s*$/,"" ).trim().replace(/^./,c=>c.toLocaleUpperCase("pt-BR"));
  sectorName=clean(sectorName);categoryName=clean(categoryName);
  return {sectorName,categoryName};
}
function parseDescription(text:string,categoryName:string){
  const q=text
    .replace(/\b(crie|criar|registre|registrar|lance|lançar|adicione|adicionar|anote|anotar|paguei|pagar|pague|gastei|gastar|comprei|comprar|recebi|receber|entrada|receita|despesa|saída|saida|lançamento|lancamento)\b/gi," ")
    .replace(/(?:r\$\s*)?\d{1,3}(?:\.\d{3})*(?:,\d{1,2})?|\d+(?:[,.]\d{1,2})?/gi," ")
    .replace(/\b(hoje|ontem|anteontem|pendente|pago|paga|recebido|recebida|dia\s+\d{1,2})\b/gi," ")
    .replace(/\bsetor\s+.+?(?=\s+categoria\b|[,;.]|$)/gi," ")
    .replace(/\bcategoria\s+.+?(?=\s+setor\b|[,;.]|$)/gi," ")
    .replace(/[,.]/g," ").replace(/\s+/g," ").trim();
  return (q||categoryName||"").slice(0,160);
}

const draftSchema=z.object({
  description:z.string().trim().min(2).max(160),
  amount:z.string().regex(/^\d{1,12}(?:\.\d{1,2})?$/),
  type:z.enum(["INCOME","EXPENSE"]),
  status:z.enum(["PAID","PENDING"]),
  date:z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  sectorName:z.string().trim().min(1).max(80),
  categoryName:z.string().trim().min(1).max(80),
});

export async function POST(request:NextRequest){
  const supabase=await createServerSupabaseClient();const{data:{user}}=await supabase.auth.getUser();
  if(!user)return NextResponse.json({error:"Entre na sua conta para criar um lançamento."},{status:401});
  const body=await request.json().catch(()=>null);
  if(!body||typeof body!=="object"||!("mode" in body))return NextResponse.json({error:"Pedido inválido."},{status:400});
  if(body.mode==="preview"){
    const parsed=z.object({mode:z.literal("preview"),message:z.string().trim().min(1).max(500)}).safeParse(body);
    if(!parsed.success)return NextResponse.json({error:"Descreva o lançamento em até 500 caracteres."},{status:400});
    const prompt=parsed.data.message;const normalized=normalize(prompt);const amount=parseAmount(prompt);
    const type=/\b(entrada|receita|recebi|recebimento|salario|vendi|venda)\b/.test(normalized)?"INCOME":/\b(despesa|saida|gastei|gasto|paguei|comprei|pagamento|conta)\b/.test(normalized)?"EXPENSE":"";
    const status=/\b(pendente|a pagar|a receber|agendado|agendada)\b/.test(normalized)?"PENDING":"PAID";
    const date=dateFromPrompt(prompt);const classification=parseClassification(prompt);const description=parseDescription(prompt,classification.categoryName);
    const draft={description,amount,type,status,date:date.toISOString().slice(0,10),...classification};
    const missing:string[]=[];
    if(!draft.description)missing.push("descrição");if(!amount||Number(amount)<=0)missing.push("valor");if(!type)missing.push("se é entrada ou saída");if(!draft.sectorName)missing.push("setor");if(!draft.categoryName)missing.push("categoria");
    const [sector,category]=await Promise.all([
      draft.sectorName?prisma.sector.findFirst({where:{userId:user.id,name:{equals:draft.sectorName,mode:"insensitive"}},select:{id:true}}):null,
      draft.categoryName?prisma.category.findFirst({where:{userId:user.id,name:{equals:draft.categoryName,mode:"insensitive"},...(draft.sectorName?{sector:{name:{equals:draft.sectorName,mode:"insensitive"}}}:{})},select:{id:true}}):null,
    ]);
    return NextResponse.json({draft,missing,sectorWillBeCreated:Boolean(draft.sectorName&&!sector),categoryWillBeCreated:Boolean(draft.categoryName&&!category)});
  }
  if(body.mode==="confirm"){
    const parsed=z.object({mode:z.literal("confirm"),draft:draftSchema}).safeParse(body);
    if(!parsed.success)return NextResponse.json({error:"O rascunho está incompleto. Confira descrição, valor, tipo, data, setor e categoria."},{status:400});
    const d=parsed.data.draft;
    if(Number(d.amount)<=0)return NextResponse.json({error:"O valor precisa ser maior que zero."},{status:400});
    const date=new Date(`${d.date}T12:00:00.000Z`);
    if(Number.isNaN(date.getTime()))return NextResponse.json({error:"Data inválida."},{status:400});
    try{
      const result=await prisma.$transaction(async tx=>{
        let sector=await tx.sector.findFirst({where:{userId:user.id,name:{equals:d.sectorName,mode:"insensitive"}}});
        let sectorCreated=false;
        if(!sector){sector=await tx.sector.create({data:{userId:user.id,name:d.sectorName}});sectorCreated=true;}
        let category=await tx.category.findFirst({where:{userId:user.id,sectorId:sector.id,name:{equals:d.categoryName,mode:"insensitive"}}});
        let categoryCreated=false;
        if(!category){category=await tx.category.create({data:{userId:user.id,sectorId:sector.id,name:d.categoryName}});categoryCreated=true;}
        const transaction=await tx.transaction.create({data:{userId:user.id,categoryId:category.id,description:d.description,amount:d.amount,type:d.type,status:d.status,date}});
        return {transaction,sectorCreated,categoryCreated};
      });
      return NextResponse.json({ok:true,created:{description:result.transaction.description,sector:d.sectorName,category:d.categoryName,sectorCreated:result.sectorCreated,categoryCreated:result.categoryCreated}});
    }catch{
      return NextResponse.json({error:"Não foi possível salvar agora. Confira se o setor/categoria e os campos estão válidos."},{status:400});
    }
  }
  return NextResponse.json({error:"Modo de operação inválido."},{status:400});
}
