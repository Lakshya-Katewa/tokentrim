import Link from "next/link";

export default function MissingReport() {
  return <main>
    <header><strong>TokenTrim</strong></header>
    <h1>Report not found</h1>
    <p>Check that you copied the full link, or ask the sender to share it again.</p>
    <Link href="/#calculator">Open the calculator</Link>
  </main>;
}
