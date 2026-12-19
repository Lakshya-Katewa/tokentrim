import {LeadForm} from "../../lead-form";
import Link from "next/link";
import {cache} from "react";
import {notFound} from "next/navigation";
import {readReport} from "../../../server/reports";
import {LinkActions,Reuse} from "../../share";
import {Results} from "../../results";
import {Recommendations} from "../../recommendations";
import {usd} from "../../money";

type Props={params:Promise<{id:string}>};
const get=cache(async(id:string)=>{
  const record=await readReport(id).catch(()=>undefined);
  if(record===null) notFound();
  if(!record || !URL.canParse(process.env.APP_URL??"")) return null;
  return {...record,url:new URL("/r/"+id,process.env.APP_URL).href};
});

export async function generateMetadata({params}:Props) {
  const report=await get((await params).id);
  if(!report) return {title:"Report temporarily unavailable · TokenTrim",robots:{index:false,follow:false}};
  const {url,snapshot}=report;
  const title=usd(snapshot.plan.annual)+" estimated annual savings · TokenTrim";
  const description="Estimated monthly API cost from "+usd(snapshot.baseline)+" to "+usd(snapshot.plan.optimized)+". Compare models, savings and trade-offs.";
  const images=[{url:url+"/opengraph-image",width:1200,height:630,alt:title}];
  return {title,description,robots:{index:false,follow:false},alternates:{canonical:url},
    openGraph:{title,description,url,images,siteName:"TokenTrim",type:"website"},twitter:{card:"summary_large_image" as const,title,description,images}};
}

export default async function Report({params}:Props) {
  const {id}=await params;
  const report=await get(id);
  if(!report) return <main>
    <header><strong>TokenTrim</strong><Link href="/">Open calculator</Link></header>
    <h1>Report temporarily unavailable</h1>
    <p>We couldn’t load this estimate. Keep the link and try again later.</p>
    <a href={"/r/"+encodeURIComponent(id)}>Retry loading report</a>
  </main>;
  const {url,created_at,snapshot}=report;
  const {lines,plan}=snapshot;
  const date=new Date(created_at).toISOString().slice(0,10);
  return <main className="reportPage">
    <header className="siteHeader">
      <strong><i aria-hidden="true"/> TokenTrim</strong>
      <Link href="/#calculator">Try your own workload ↗</Link>
    </header>
    <section id="recommendations" aria-labelledby="reportHeading">
      <small>PUBLIC REPORT · {date} UTC</small>
      <h1 id="reportHeading" className="reportHeading">LLM cost report</h1>
      <p className="printSource">Public report · {url}</p>
      <p className="reportIntro">{lines.length} workload{lines.length===1?"":"s"} · Prices and estimates reflect the original calculation. Opening this report leaves your calculator draft unchanged.</p>
      <section id="report-actions" aria-label="Sharing and printing">
        <p>Anyone with this link can see models, usage and costs. Contact details and original descriptions are excluded.</p>
        <LinkActions url={url} printable/>
      </section>
      <nav aria-label="Report sections" className="reportNav">
        <a href="#costs">Costs</a><a href="#decisions">Recommendations</a><a href="#assumptions">Inputs</a>
      </nav>
      <div id="costs">
        <h2>Cost comparison</h2>
        <Results plan={plan} baseline={snapshot.baseline} pricing={snapshot.pricing} published/>
      </div>
      <p className="otherScenario">Keeping the current models and applying only cache and batch discounts would cost <strong>{usd(snapshot.sameModel)}/month</strong>. This is a separate scenario.</p>
      <div id="contact">
        <LeadForm reportId={id} saved={plan.saved}/>
      </div>
      <section id="decisions" aria-label="Workload decisions">
        <Recommendations plan={plan} lines={lines}/>
      </section>
      <section id="assumptions" aria-labelledby="assumptions-title">
        <small>CALCULATION DETAILS</small>
        <h2 id="assumptions-title">Inputs and assumptions</h2>
        <p>Quality ratings reviewed {snapshot.quality} · Cache and batch rules checked {snapshot.rules}</p>
        {lines.map((line,i)=><article className="proposal reportInput" key={i}>
          <small>WORKLOAD {i+1} · {line.task}</small>
          <h3>{line.model}</h3>
          <p>{line.quality} · {line.strategy==="retain"?"Keep difficult calls on the current model":"Allow model changes"}</p>
          <dl>
            <div><dt>Calls / month</dt><dd>{Number(line.calls).toLocaleString("en-US")}</dd></div>
            <div><dt>Input tokens / call</dt><dd>{Number(line.input).toLocaleString("en-US")}</dd></div>
            <div><dt>Output tokens / call</dt><dd>{Number(line.output).toLocaleString("en-US")}</dd></div>
            <div><dt>Repeated prefix</dt><dd>{line.prefix}%</dd></div>
            <div><dt>Cache hit rate</dt><dd>{line.hits}%</dd></div>
            <div><dt>Batch eligible</dt><dd>{line.batch}%</dd></div>
            <div><dt>Easy calls</dt><dd>{line.easy}%</dd></div>
            <div><dt>DeepSeek peak share</dt><dd>{line.peak}%</dd></div>
          </dl>
        </article>)}
      </section>
      <div className="reportReuse">
        <h2>Run your own comparison</h2>
        <p>Use these inputs with current prices. You’ll be asked before your local draft is replaced. This public report stays unchanged.</p>
        <Reuse lines={lines}/>
        <a href="#report-actions">Back to sharing ↑</a>
      </div>
    </section>
  </main>;
}
