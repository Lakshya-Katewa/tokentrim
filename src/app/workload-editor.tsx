import {type Ref} from "react";
import {models,providers,tasks,qualities,sample,selectModel,suggestedEasy,type Draft} from "../engine/baseline";
import {assess} from "../engine/quality";
import {counts,editorErrors,normalizeCount,shares,shareValue,type ShareKey} from "../contracts/editor";

type Props={
  line:Draft; index:number; editor:Ref<HTMLSelectElement>; update:(next:Draft)=>void;
  duplicate?:()=>void; remove?:()=>void;
};

export function WorkloadEditor({line,index,editor,update,duplicate,remove}:Props) {
  const quality=assess(line.model,line.task,line.quality);
  const errors=editorErrors(line);
  const direct=models.some(m=>m.name===line.model && m.provider==="DeepSeek");
  const advancedError=(Object.keys(shares) as ShareKey[]).some(key=>errors[key]);
  const hints:Record<ShareKey,string>={
    prefix:"Count the identical opening tokens, such as a shared system prompt.",
    hits:"Use the measured share of synchronous calls that reuse the prefix. Changing models resets this to 0%.",
    batch:"Include only requests that can wait up to a day, such as overnight tagging.",
    easy:suggestedEasy(line.task)==="20"
      ? "We suggest 20% for repetitive labels. Test that assumption on real examples. Changing task resets this share."
      : "Start at 0% until you identify routine calls. Changing task resets this share.",
    peak:"Direct DeepSeek pricing uses peak hours on weekdays 01:00–04:00 and 06:00–10:00 UTC except Chinese public holidays. Other calls cost half as much."
  };
  return <article className="workloadEditor" aria-labelledby="jobTitle">
    <div className="row">
      <h2 id="jobTitle">Workload {index+1}</h2>
      <button className="link" onClick={()=>{if(confirm("Replace this workload with the example?")) update(sample);}}>Load example</button>
    </div>
    <fieldset>
      <legend>01 · Model and usage</legend>
      <label>Provider and model<select ref={editor} value={line.model}
        onChange={e=>update(selectModel(line,e.target.value))}>
        {providers.map(provider=><optgroup key={provider} label={provider}>
          {models.filter(m=>m.provider===provider).map(m=><option key={m.name} value={m.name}>{provider} · {m.name}</option>)}
        </optgroup>)}
      </select></label>
      <div className="inputs">
        {(Object.keys(counts) as (keyof typeof counts)[]).map(key=><div key={key}>
          <label htmlFor={key}>{counts[key]}</label>
          <input id={key} inputMode="numeric" maxLength={100} value={line[key]}
            aria-invalid={!!errors[key]} aria-describedby={errors[key]?key+"-error":key==="calls"?"callHint":undefined}
            onChange={e=>update({...line,[key]:normalizeCount(e.target.value)})}/>
          {errors[key] && <p className="fieldError" id={key+"-error"}>{errors[key]}</p>}
          {key==="calls" && <p className="hint" id="callHint">Count billable model requests. One chat can make several calls.</p>}
        </div>)}
      </div>
      <details className="tokenGuide">
        <summary>How do I find my token averages?</summary>
        <p>For this model, divide monthly input tokens by monthly calls. Repeat for billed output tokens, including reasoning tokens where charged.</p>
        <p>For example, 80 million input and 20 million output tokens over 40,000 calls average 2,000 in and 500 out per call. Round to whole tokens.</p>
      </details>
    </fieldset>
    <fieldset>
      <legend>02 · Task and quality</legend>
      <label>Task type<select value={line.task} onChange={e=>update({...line,task:e.target.value,easy:suggestedEasy(e.target.value)})}>
        {tasks.map(task=><option key={task}>{task}</option>)}
      </select></label>
      <label>Quality requirement<select value={line.quality} onChange={e=>update({...line,quality:e.target.value})}>
        {qualities.map(q=><option key={q}>{q}</option>)}
      </select></label>
      <p className="qualityNote">{quality.tier} for {line.task}.
        {" "}{quality.eligible?"":"Outside your quality filter. "}<a href="#compare">See evidence ↓</a></p>
    </fieldset>
    <details className="advanced">
      <summary>Advanced settings
        <span>{advancedError?"Check percentages":`Prefix ${line.prefix}% · Hits ${line.hits??0}% · Batch ${line.batch}% · Easy ${shareValue(line,"easy")}%`}</span>
      </summary>
      {(Object.keys(shares) as ShareKey[]).map(key=>{
        if(key==="peak" && !direct && !errors.peak) return null;
        const value=shareValue(line,key);
        return <div className="share" key={key}>
          <label htmlFor={key}>{shares[key]} (%)</label>
          <div className="row">
            <input type="range" aria-label={shares[key]+" slider"} min="0" max="100"
              value={errors[key]?0:Number(value)} onChange={e=>update({...line,[key]:e.target.value})}/>
            <input id={key} inputMode="numeric" maxLength={100} value={value} aria-invalid={!!errors[key]}
              aria-describedby={key+"-hint"+(errors[key]?" "+key+"-error":"")}
              onChange={e=>update({...line,[key]:e.target.value})}/>
          </div>
          {errors[key] && <p id={key+"-error"} className="fieldError">{errors[key]}</p>}
          <p className="hint" id={key+"-hint"}>{hints[key]}</p>
        </div>;
      })}
      <label className="allModels"><input type="checkbox" checked={line.strategy==="retain"}
        onChange={e=>update({...line,strategy:e.target.checked?"retain":"auto"})}/>
        Keep difficult calls on the current model</label>
      <p className="hint">Unchecked allows a full switch. At 100% easy, all calls can move.</p>
    </details>
    {advancedError && <p role="alert">Open advanced settings to correct the highlighted percentages.</p>}
    <div className="row editorActions">
      <button disabled={!duplicate} onClick={duplicate}>Duplicate</button>
      <button disabled={!remove} onClick={remove}>Remove</button>
    </div>
  </article>;
}
