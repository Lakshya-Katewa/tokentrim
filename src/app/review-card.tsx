import {models,providers,qualities,tasks} from "../engine/baseline";
import {editCard,type inspectCard,type Card} from "../contracts/review";

const labels={provider:"Billing provider",model:"Model",monthlyRequests:"Monthly API calls",
  inputTokens:"Input tokens / call",outputTokens:"Output tokens / call",task:"Task type",
  quality:"Quality requirement",repeatedPrefix:"Repeated prefix (%)",batchEligible:"Batch eligible (%)"};

const explanations={
  provider:"Check who bills you for this model.",
  model:"Confirm the exact model on your invoice.",
  monthlyRequests:"Check your monthly count of billable requests.",
  inputTokens:"Divide monthly input tokens by API calls.",
  outputTokens:"Divide billed output tokens by API calls.",
  task:"Check the closest match to your workload.",
  quality:"Choose the minimum quality you need.",
  repeatedPrefix:"Count only identical opening tokens. Enter 0 if none.",
  batchEligible:"Count only calls that can wait 24 hours. Enter 0 if none."
};

type Props={
  card:Card; index:number; check:ReturnType<typeof inspectCard>;
  edit:(next:Card)=>void; move?:()=>void; remove?:()=>void;
};

export function ReviewCard({card,index,check,edit,move,remove}:Props) {
  const options:Partial<Record<keyof Card["values"],readonly string[]>>={
    provider:providers,model:models.filter(m=>m.provider===card.values.provider).map(m=>m.name),
    task:tasks,quality:qualities};
  const title="review-"+card.id;
  return <section className="draftPanel reviewCard" aria-labelledby={title}>
    <div className="row">
      <div>
        <small>{check.problems?check.problems+" TO COMPLETE":"ALL FIELDS FILLED"}</small>
        <h3 tabIndex={-1} id={title}>Workload {index+1} · {card.values.task||"Choose a task"}</h3>
      </div>
      <div className="reviewTools">
        {move && <button className="link" onClick={move}>Move up</button>}
        {remove && <button className="link" onClick={remove}>Remove</button>}
      </div>
    </div>
    {card.original.needsCallCount && !card.values.monthlyRequests &&
      <p className="volumeWarning">Enter monthly API calls. A ticket or session can trigger several billable requests.</p>}
    <div className="draftFields">{check.fields.map(({key,value,badge,problem,issue})=>{
      const id=title+"-"+key;
      const disabled=key==="model" && !card.values.provider;
      const hint=disabled?"Choose a billing provider first.":
        badge==="Invalid" ? issue?.code==="custom"?issue.message:
          key==="monthlyRequests"?"Enter 1–1,000,000,000 whole calls.":
          key.endsWith("Tokens")?"Enter 0–200,000 whole tokens.":"Enter a whole percentage from 0 to 100.":
        badge==="Estimated" || badge==="Missing"?explanations[key]:"";
      const props={id,value,required:true,"aria-invalid":problem,
        "aria-describedby":hint?id+"-hint":undefined};
      return <div key={key}>
        <label htmlFor={id}>{labels[key]} <span data-state={badge}>{badge}</span></label>
        {options[key] ? <select {...props} disabled={disabled} onChange={e=>edit(editCard(card,key,e.target.value))}>
          <option value="">Select…</option>
          {options[key].map(option=><option key={option}>{option}</option>)}
        </select> : <input {...props} inputMode="numeric" maxLength={100}
          onChange={e=>edit(editCard(card,key,e.target.value))}/>}
        {hint && <p id={id+"-hint"} className={badge==="Invalid"?"fieldError":"reviewHint"}>{hint}</p>}
      </div>;
    })}</div>
  </section>;
}
