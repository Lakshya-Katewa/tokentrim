import {ImageResponse} from "next/og";
import {readReport} from "../../../../server/reports";
import {usd} from "../../../money";

export async function GET(_:Request,{params}:{params:Promise<{id:string}>}) {
  const record=await readReport((await params).id).catch(()=>undefined);
  if(record===undefined) return new Response(null,{status:503});
  if(!record) return new Response(null,{status:404});
  const amount=usd(record.snapshot.plan.annual);
  return new ImageResponse(<div style={{display:"flex",flexDirection:"column",justifyContent:"space-between",
    background:"#103b37",color:"white",width:"100%",height:"100%",padding:70,fontSize:46}}>
    <div>TokenTrim</div>
    <div style={{display:"flex",flexDirection:"column"}}>
      <div style={{fontSize:Math.min(144,Math.floor(1520/amount.length)),color:"#baf795"}}>{amount}</div>
      <div>Estimated annual savings</div>
    </div>
    <div style={{display:"flex",fontSize:30}}>LLM cost report · USD · {record.snapshot.pricing}</div>
  </div>,{width:1200,height:630});
}
