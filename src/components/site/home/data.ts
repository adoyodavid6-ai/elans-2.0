/**
 * Homepage content (D-056). Plain statements about how Elans works; no client names, results or quotes.
 * Prices are indicative starting points (setup / month, KES, excl. VAT).
 */
export type Tag = "input" | "AI" | "rule" | "you approve" | "done";
export interface Department {
  k: string; // short name (tab)
  t: string; // title
  p: string; // summary
  w: string[]; // who it is for
  l: [string, string][]; // example solutions + typical build time
  f: string[]; // example workflow steps
  tg: Tag[];
  pr: string;
  href: string;
}

const RAW_DEPARTMENTS: Omit<Department, "href">[] = [
{k:'Finance',t:'Finance & accounting',p:'Invoices, reconciliations, month-end close, expenses, cash-flow forecasts and statutory filings, with approvals wherever money moves.',w:['CFO','Finance manager','Accountants'],l:[['AP invoice capture & coding','3–5 wks'],['Month-end close assistant','4–6 wks'],['Cash-flow forecasting','3–5 wks'],['eTIMS compliance','3–5 wks']],f:['Supplier invoice arrives by email','AI reads supplier, amounts and VAT','Matched to purchase order and delivery note','Over KES 250,000? Sent to the CFO','Posted to your accounting system'],tg:['input','AI','rule','you approve','done'],pr:'KES 120,000 / 20,000'},
{k:'Sales & service',t:'Sales & customer service',p:'Every enquiry answered in minutes on WhatsApp, web, email or phone; quotes drafted from your price list; follow-ups that never slip.',w:['Sales lead','Customer service','Owner'],l:[['Instant lead response','2–4 wks'],['Quote & proforma generator','3–4 wks'],['AI receptionist + follow-up','3–5 wks'],['Pipeline follow-up reminders','2–3 wks']],f:['Customer asks for a price on WhatsApp','AI answers from your catalogue','Quote drafted from the current price list','Discount above limit? Manager approves','Quote sent; follow-up booked in 3 days'],tg:['input','AI','rule','you approve','done'],pr:'KES 120,000 / 20,000'},
{k:'Operations',t:'Operations & supply chain',p:'Stock watched daily, reorders suggested, deliveries captured from a phone photo, suppliers chased automatically.',w:['COO','Store keeper','Logistics'],l:[['Stock monitoring & reorder','3–4 wks'],['Delivery note & GRN capture','2–3 wks'],['Supplier follow-ups','2–3 wks'],['Stock-take assistant','2–3 wks']],f:['Daily stock levels read from your system','Items below reorder point found','Purchase requisition drafted','Store manager approves','Supplier receives the order'],tg:['input','rule','AI','you approve','done'],pr:'KES 120,000 / 20,000'},
{k:'People & HR',t:'People & HR',p:'Recruitment admin, onboarding, leave and statutory payroll checks, and answers to the questions staff ask every week.',w:['HR manager','Line managers','Payroll'],l:[['Payroll statutory calculations','3–4 wks'],['New-hire onboarding','2–3 wks'],['Leave & HR requests','2–3 wks'],['Staff policy assistant','2–3 wks']],f:['Offer accepted in the HR system','Contract and welcome pack prepared','Accounts requested from IT','HR checks the pack','Day-one schedule sent to the new hire'],tg:['input','AI','rule','you approve','done'],pr:'KES 120,000 / 20,000'},
{k:'Leadership',t:'Leadership & reporting',p:'KPI packs, management accounts and board reports that assemble themselves from your systems, with plain-language commentary.',w:['CEO','Board','Department heads'],l:[['Automated management reporting','3–5 wks'],['Morning KPI pack','2–3 wks'],['Budget variance alerts','2–3 wks'],['Board pack drafting','3–4 wks']],f:['Data pulled from finance, sales and ops','Figures checked against last month','Commentary drafted in plain English','Finance lead reviews','Pack lands in your inbox at 07:00'],tg:['input','rule','AI','you approve','done'],pr:'KES 120,000 / 20,000'},
{k:'Compliance & IT',t:'Compliance, risk & IT',p:'Statutory calendars, data protection requests, audit trails, ticket triage and access requests, run as tracked workflows.',w:['Compliance officer','IT lead','DPO'],l:[['Statutory deadline guardian','2–3 wks'],['Data protection operations','3–5 wks'],['IT ticket triage','2–3 wks'],['Access request workflow','2–3 wks']],f:['Ticket or request arrives','AI classifies urgency and type','Routed by your rules','Sensitive access? Owner approves','Closed with a full audit record'],tg:['input','AI','rule','you approve','done'],pr:'KES 120,000 / 20,000'}];

const DEPT_HREF: Record<string, string> = {
  Finance: "/solutions/finance-accounting",
  "Sales & service": "/solutions/customer-service",
  Operations: "/solutions/inventory-supply",
  "People & HR": "/solutions/hr-recruitment",
  Leadership: "/solutions/business-intelligence",
  "Compliance & IT": "/solutions/compliance-workflow",
};
export const DEPARTMENTS: Department[] = RAW_DEPARTMENTS.map((d) => ({ ...d, href: DEPT_HREF[d.k] ?? "/solutions" }));

/** Delivery stages: [name, duration, summary, what you get]. */
export const STAGES: [string, string, string, string[]][] = [['Discover','Free · 10 min','A ten-minute assessment ranks where automation would pay back first across your departments.',['Self-serve assessment','Preliminary report','Optional 20-minute call']],['Diagnose','1–2 weeks','We measure today’s baseline: volumes, time, errors, data quality and systems. Credited against your build.',['Process walk-through with your staff','Baseline for one agreed number','Fixed-scope quote']],['Design','1 week','We agree the workflow, who approves what, and the number we will report before anything is built.',['Before/after workflow maps','Approval matrix','Test set from your real examples']],['Build','2–6 weeks','Rules for money and compliance, AI for reading and language, every output checked and logged.',['Integrations, sandbox first','Tested against your examples','Staff training']],['Prove','4–8 weeks','The automation runs on real work with closer human review, measured against the baseline.',['Daily review of exceptions','Thresholds tuned with you','Go / no-go on the agreed number']],['Run','Ongoing','We monitor, maintain and improve it, and report monthly. A named engineer is accountable.',['Monitoring and incident response','Monthly report','Kill switch in your portal']]];

export const HOME_FAQS: [string, string][] = [['Do you only automate payments?','No. Elans covers 29 business functions: finance, sales and service, operations and supply chain, procurement, HR, reporting, compliance and IT. Payments are one of many.'],['Will AI make decisions about money on its own?','No. Money, tax and approvals run as fixed rules. Anything financial, irreversible or customer-facing waits for a person unless you choose otherwise for that action type.'],['Do we have to replace our systems?','Usually not. We connect to what you use: Microsoft 365, Google Workspace, accounting systems, ERPs, spreadsheets and messaging. Where a system is the real problem, we say so and quote that separately.'],['How long until something is running?','Most single workflows take 2–6 weeks to build, then a supervised Prove period of 4–8 weeks on real work.'],['What does it cost?','Single workflows start from KES 120,000 setup plus a monthly run fee from KES 20,000. Prices are indicative until confirmed in your written quote and exclude VAT.']];
