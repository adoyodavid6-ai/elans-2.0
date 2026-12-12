import { requireStaff } from "@/lib/auth";
import { asStaff } from "@/lib/ops/data";
import { getCatalogue } from "@/lib/content";
import { createWork } from "@/app/ops/work-actions";
import { PageTitle, Panel } from "@/components/app/AppShell";
import { Field, Input, Select, SubmitButton, Textarea } from "@/components/app/Form";

export const metadata = { title: "New work order" };

export default async function NewWork({ searchParams }: { searchParams: Promise<{ client?: string }> }) {
  const sp = await searchParams;
  const u = await requireStaff();
  const [clients, cat] = await Promise.all([
    asStaff(u, (tx) => tx<{ id: string; name: string; kind: string }[]>`select id, name, kind from ops_client_list()`),
    getCatalogue(),
  ]);
  return (
    <>
      <PageTitle crumbs={[{ href: "/ops/work", label: "Client work" }]} title="New work order"
        description="For work agreed by phone, email or in a meeting. Clients can also submit work themselves in the portal. You send the quote on the next screen; payment terms are always a 35% deposit before work starts and the 65% balance on completion." />
      <form action={createWork} className="grid gap-6 xl:grid-cols-[1fr_22rem]">
        <Panel title="The work">
          <div className="grid gap-4">
            <Field label="Client *">
              <Select name="tenantId" required defaultValue={sp.client ?? ""}>
                <option value="" disabled>Choose a client</option>
                {clients.map((c) => <option key={c.id} value={c.id}>{c.name}{c.kind !== "client" ? ` (${c.kind})` : ""}</option>)}
              </Select>
            </Field>
            <Field label="Title *"><Input name="title" required minLength={3} maxLength={200} placeholder="e.g. Automate supplier invoice approvals" /></Field>
            <Field label="What the client needs"><Textarea name="description" rows={6} placeholder="The problem, the systems involved, who uses it and what good looks like." /></Field>
          </div>
        </Panel>
        <div className="space-y-6">
          <Panel title="Details">
            <div className="grid gap-4">
              <Field label="Related solution (optional)">
                <Select name="solution" defaultValue="">
                  <option value="">None / custom</option>
                  {cat.solutions.map((s) => <option key={s.slug} value={s.slug}>{s.name}</option>)}
                </Select>
              </Field>
              <Field label="Priority"><Select name="priority" defaultValue="normal">{["low", "normal", "high", "urgent"].map((p) => <option key={p}>{p}</option>)}</Select></Field>
              <Field label="Client would like it by"><Input name="desired" type="date" /></Field>
            </div>
          </Panel>
          <SubmitButton className="h-11 w-full" pendingText="Creating…">Open work order</SubmitButton>
        </div>
      </form>
    </>
  );
}
