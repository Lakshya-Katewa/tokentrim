import type {StoredPlan} from "../server/reports";
import {offer} from "../contracts/lead";
import {SavingsDashboard} from "./savings-dashboard";
import {usd} from "./money";

type Props={plan:StoredPlan;baseline:number;pricing:string;published?:boolean};

export function Results({plan,baseline,pricing,published=false}:Props) {
  const {modelDelta,routing,cache,batch,optimized,saved,annual}=plan;
  const followUp=offer(saved);
  const review=plan.rows.some(row=>!row.chosen.quality.eligible || row.status==="review");
  return <>
    <SavingsDashboard baseline={baseline} pricing={pricing}
      figures={{modelDelta,routing,cache,batch,optimized,saved,annual}}/>
    {review && <p className="warning">Review the model limits and quality requirements below. Some workloads retain their current model without a quality endorsement.</p>}
    <div className="nextAction">
      <div>
        <h3>{followUp==="callback"?"Explore a Meterline commitment":
          followUp==="price_alert"?"Watch for lower model prices":"Review the trade-offs before switching"}</h3>
        <p>{followUp==="callback"?
          "Your estimated savings exceed $1,000 a month. Ask Meterline about volume pricing and routing.":
          followUp==="price_alert"?"Estimated savings are below $50 a month. Register interest in price drops for your stack.":
          "Compare the shortlisted models on representative requests before moving traffic."}</p>
        {followUp==="callback" && <p>With a hypothetical extra 20% off the proposed bill, the estimate would be {usd(plan.contract)}/mo. This scenario is separate from the savings above.</p>}
      </div>
      <a href={published?(followUp?"#contact":"#report-actions"):"#share-report"}>{published?
        followUp==="callback"?"Callback options ↓":followUp==="price_alert"?"Price-drop options ↓":"Share report ↑":
        "Share & follow up ↓"}</a>
    </div>
  </>;
}
