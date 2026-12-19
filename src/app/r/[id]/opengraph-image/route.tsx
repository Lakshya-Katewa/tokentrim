import {ImageResponse} from "next/og";
import {readReport} from "../../../../server/reports";
import {usd} from "../../../money";

export async function GET(_:Request,{params}:{params:Promise<{id:string}>}) {
  const record=await readReport((await params).id).catch(()=>undefined);
  if(record===undefined) return new Response(null,{status:503});
  if(!record) return new Response(null,{status:404});
  const {baseline,plan,pricing}=record.snapshot;
  const amount=usd(plan.annual);
  const monthly="Monthly cost   "+usd(baseline)+" → "+usd(plan.optimized);
  return new ImageResponse(<div style={{display:"flex",flexDirection:"column",justifyContent:"space-between",
    background:"#103b37",color:"white",width:"100%",height:"100%",padding:"58px 72px",fontSize:42}}>
    <div style={{display:"flex",alignItems:"center",justifyContent:"space-between"}}>
      <div style={{display:"flex",alignItems:"center"}}>
        <svg width="60" height="60" viewBox="0 0 40 40">
          <rect width="40" height="40" rx="12" fill="#baf795"/>
          <path d="M8 10h24l-3 6H5zm7 9h11l-6 12H9z" fill="#103b37"/>
        </svg>
        <span style={{marginLeft:16}}>TokenTrim</span>
      </div>
      <div style={{fontSize:26,color:"#cde6de",letterSpacing:3}}>LLM COST REPORT</div>
    </div>
    <div style={{display:"flex",flexDirection:"column"}}>
      <div style={{fontSize:Math.min(144,Math.floor(1460/amount.length)),color:"#baf795",letterSpacing:-2}}>{amount}</div>
      <div>Estimated annual savings</div>
    </div>
    <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",borderTop:"2px solid #507970",paddingTop:26}}>
      <div style={{fontSize:Math.min(34,Math.floor(1050/monthly.length))}}>{monthly}</div>
      <div style={{display:"flex",fontSize:25,color:"#cde6de"}}>USD · {pricing}</div>
    </div>
  </div>,{width:1200,height:630});
}
