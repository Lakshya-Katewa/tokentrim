export function usd(n:number) {
  return n > 0 && n < .01 ? "<$0.01" : n.toLocaleString("en-US",{style:"currency",currency:"USD"});
}
