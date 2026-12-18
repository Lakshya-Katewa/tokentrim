import {z} from "zod";

export const bands=["Under $500","$500–$2,499","$2,500–$9,999","$10,000+"] as const;
const clean=(max:number)=>z.string().regex(/^[^\p{Cc}]*$/u).trim().min(1).max(max);
export const leadRequest=z.strictObject({
  requestId:z.uuidv4(),reportId:z.uuidv4(),
  email:clean(254).toLowerCase().pipe(z.email()),
  company:clean(150).optional(),role:clean(100).optional(),spendBand:z.enum(bands).optional(),
  intent:z.enum(["report","callback","price_alert"]),consent:z.boolean()
}).refine(data=>data.consent===(data.intent!=="report"));

export function offer(saved:number) {
  return saved>1000?"callback":saved<50?"price_alert":null;
}
