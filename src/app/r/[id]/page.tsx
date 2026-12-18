import Link from "next/link";
import {cache} from "react";
import {notFound} from "next/navigation";
import {readReport} from "../../../server/reports";
import {LinkActions,Reuse} from "../../share";
import {Recommendations} from "../../recommendations";
import {usd} from "../../money";

type Props={params:Promise<{id:string}>};
const get=cache(async(id:string)=>{
  const record=await readReport(id);
  if(!record) notFound();
  return {...record,url:new URL("/r/"+id,process.env.APP_URL).href};
});

export async function generateMetadata({params}:Props) {
  const {url,snapshot}=await get((await params).id);
  const title=usd(snapshot.plan.annual)+" estimated annual savings · TokenTrim";
  const description="Monthly API costs and model recommendations for "+snapshot.lines.length+" workload(s).";
  const images=[{url:url+"/opengraph-image",width:1200,height:630,alt:title}];
  return {title,description,robots:{index:false,follow:false},alternates:{canonical:url},
    openGraph:{title,description,url,images},twitter:{card:"summary_large_image" as const,title,description,images}};
}

export default async function Report({params}:Props) {
  const {url,created_at,snapshot}=await get((await params).id);
  const {lines,plan}=snapshot;
  return <main>
    <header><strong>TokenTrim</strong><Link href="/">New estimate ↗</Link></header>
    <section id="recommendations">
      <small>PUBLIC REPORT · {created_at.slice(0,10)} UTC</small>
      <h1>{usd(snapshot.baseline)}<br/><em>current monthly cost</em></h1>
      <p>Standard USD prices from {snapshot.pricing}. Quality review {snapshot.quality}. Prices and assumptions are frozen at creation.</p>
      <Recommendations plan={plan} lines={lines}/>
      <p>Keeping the current models and optimising cache and batch alone would cost {usd(snapshot.sameModel)}/month. This is a separate scenario.</p>
      <h2>Inputs and assumptions</h2>
      {lines.map((line,i)=><article className="proposal" key={i}>
        <small>WORKLOAD {i+1} · {line.task}</small>
        <h3>{line.model}</h3>
        <p>{Number(line.calls).toLocaleString("en-US")} calls/month · {line.input} input and {line.output} output tokens per call</p>
        <p>{line.quality} · {line.prefix}% shared prefix · {line.hits}% cache hits · {line.batch}% batch eligible · {line.easy}% easy traffic · {line.peak}% peak traffic</p>
        <p>{line.strategy==="retain"?"Keep the current model on difficult calls.":"Allow model changes."}</p>
      </article>)}
      <Reuse lines={lines}/>
      <h2>Anyone with this link can view the report</h2>
      <LinkActions url={url}/>
    </section>
  </main>;
}
