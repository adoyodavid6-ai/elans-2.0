/**
 * The Elans legal set (D-057): five documents written to bind together.
 * - Terms of Service is the master agreement and incorporates the other four by reference.
 * - Shared definitions (section "Definitions" in the Terms) apply in every document.
 * - One version number and effective date for the whole set, so they never drift apart.
 * Placeholders ({{ENTITY}}, {{ODPC}}, {{EMAIL}}) are filled from site settings.
 * Owner decision (2026-12-12): published without a draft notice.
 */
export const LEGAL_VERSION = "1.0";
export const LEGAL_EFFECTIVE = "12 December 2026";

export interface LegalDoc {
  title: string;
  short: string;
  /** What kind of document it is and how it binds. */
  nature: string;
  summary: string;
  body: string;
}

/** Order of precedence when documents conflict (highest first). Notices are listed for completeness. */
export const LEGAL_PRECEDENCE: {
  label: string;
  href?: string;
  note: string;
}[] = [
  {
    label: "Your signed Proposal or Order Form",
    note: "Scope, price, timelines and any terms you specifically negotiated.",
  },
  {
    label: "Data Processing Agreement",
    href: "/legal/dpa",
    note: "Wins on anything about personal data we process for you.",
  },
  {
    label: "Terms of Service",
    href: "/legal/terms",
    note: "The master agreement for the website and all services.",
  },
  {
    label: "Acceptable Use Policy",
    href: "/legal/acceptable-use",
    note: "Rules for how the platform may be used; part of the Terms.",
  },
  {
    label: "Privacy Notice and Cookie Notice",
    href: "/legal/privacy",
    note: "Explain how we handle personal data as a controller; incorporated into the Terms.",
  },
];

export const LEGAL: Record<string, LegalDoc> = {
  terms: {
    title: "Terms of Service",
    short: "Terms",
    nature:
      "Master agreement. Binding on everyone who uses the website, and on every client.",
    summary:
      "The agreement that governs the Elans website and services, and that brings the other four documents into force.",
    body: `## 1. About these terms
These Terms of Service ("**Terms**") are an agreement between {{ENTITY}} ("**Elans**", "**we**", "**us**") and you. They apply when you visit the website, use a free tool (such as the assessment or ROI calculators), book a session, or become a client.

By using the website or signing a Proposal you accept these Terms and the documents they incorporate in section 3. If you accept on behalf of an organisation, you confirm you are authorised to bind it.

## 2. Definitions
These definitions apply in these Terms and in every document in section 3.
- **Client**: an organisation that has signed a Proposal or Order Form with Elans.
- **Proposal** or **Order Form**: the signed document setting out scope, price, timelines and any negotiated terms.
- **Services**: the assessment, diagnostics, design, build, run and support services described in a Proposal, and the free tools on the website.
- **Platform**: the Elans software, client portal, automations and AI agents we operate for Clients.
- **Client Data**: data a Client, its staff or its customers put into, or that is produced for them by, the Platform.
- **Personal Data**, **Data Controller**, **Data Processor**, **Data Subject** and **Processing**: as defined in Kenya's Data Protection Act, 2019 (the "**DPA 2019**").
- **Authorised User**: a person a Client allows to use its portal account.
- **Approval Gate**: the step at which a named person must approve an action before the Platform carries it out.
- **Kill Switch**: the control that stops an automation, or every automation on an account, immediately.

## 3. Documents that form part of these Terms
The following documents are incorporated into these Terms and bind you as if written here:
1. the [Acceptable Use Policy](/legal/acceptable-use), for anyone using the Platform;
2. the [Data Processing Agreement](/legal/dpa), for every Client whose automations process Personal Data;
3. the [Privacy Notice](/legal/privacy), which explains how we handle Personal Data as a Data Controller; and
4. the [Cookie Notice](/legal/cookies), which explains the cookies and similar technologies on the website.

**Order of precedence.** If documents conflict, this order applies, highest first: (a) your signed Proposal or Order Form; (b) the Data Processing Agreement, on anything concerning Personal Data we process for you; (c) these Terms; (d) the Acceptable Use Policy; (e) the Privacy Notice and Cookie Notice. A Proposal only overrides these Terms where it says so expressly.

## 4. The website and free tools
- Website content, calculators and assessment reports are general information and estimates. They are not legal, tax, financial, medical or other professional advice, and they do not guarantee results.
- Illustrative examples and sample data are labelled as such. Photos on the website may be illustrative; they do not show real Elans clients unless we say so.
- Prices marked "from" or "indicative" are starting points. Only a signed Proposal sets a binding price and scope.
- You must not misuse the website, as described in the [Acceptable Use Policy](/legal/acceptable-use).

## 5. Client engagements
- **Scope.** We deliver the Services described in the Proposal. Changes are agreed in writing before work starts on them.
- **Stages.** Engagements follow the Elans Method: Discover, Diagnose, Design, Build, Prove and Run. Nothing goes live until it has passed the Prove stage, unless you instruct otherwise in writing.
- **Human oversight.** Financial, irreversible, filing and customer-facing actions pass an Approval Gate unless you choose, in writing and per action type, to let them run without one. You remain responsible for decisions taken by your Authorised Users at an Approval Gate.
- **Your systems.** You give us the access we reasonably need, keep your own systems licensed and supported, and tell us promptly about changes that affect an automation.
- **Kill Switch.** You can stop any automation, or your whole account, at any time from your portal. We may use it too, as set out in section 9.

## 6. Fees and payment
- Fees, payment schedule and currency are set in the Proposal. Unless stated otherwise, prices are in Kenya shillings and exclude VAT, which is added at the applicable rate.
- **Set-up fees are paid in two parts: a deposit of 35% before any work starts, and the remaining 65% on completion.** The deposit is invoiced when you accept the quote and is due within 7 days; we start work once it is paid. The balance is invoiced when you accept the completed work and is due within 14 days. This applies to every piece of work, including change orders.
- Monthly run fees are invoiced monthly in advance; usage above an included allowance is invoiced monthly in arrears.
- Other invoices are due within 14 days. We may pause non-essential work on accounts more than 30 days overdue after giving 7 days' written notice. Pausing never deletes Client Data.
- Paid sessions booked on the website are confirmed once payment is received. The cancellation and refund terms for each session are shown before you pay.

## 7. Client Data and AI
- **Ownership.** You own your Client Data. You give us a limited right to use it only to provide the Services, as described in the [Data Processing Agreement](/legal/dpa).
- **No training.** Neither we nor our AI providers use Client Data to train AI models.
- **AI outputs.** AI outputs are checked against rules and confidence thresholds, and uncertain outputs go to a person. Because AI can make mistakes, outputs that matter must pass an Approval Gate, and we do not make automated clinical, legal, credit, hiring or dismissal decisions.
- **Security.** We maintain the safeguards described on our [Trust page](/trust) and in the Data Processing Agreement.

## 8. Intellectual property
- We own the Platform, our methods, templates, tools and know-how, including improvements made while serving you, provided they contain none of your Client Data or Confidential Information.
- Deliverables made specifically for you (for example reports and workflow designs) are licensed to you for your internal business use for as long as you use them, and permanently once paid for in full.
- You own your trademarks and content. You let us use them only to provide the Services, and to name you as a client only with your written permission.

## 9. Suspension
We may suspend an automation or an account, using the Kill Switch where possible, if: (a) it breaches the [Acceptable Use Policy](/legal/acceptable-use); (b) it creates a security risk or risk of harm to people; (c) we are required to by law or a regulator; or (d) fees are overdue as set out in section 6. We will tell you why, give you the chance to fix the problem where the risk allows, and restore service as soon as it is fixed.

## 10. Confidentiality
Each party keeps the other's non-public business information confidential, uses it only for the engagement, and shares it only with people who need it and are bound by similar duties. This does not apply to information that is public, already known, independently developed, or that must be disclosed by law. Personal Data is governed by the Data Processing Agreement.

## 11. Warranties
We provide the Services with reasonable skill and care, by suitably qualified people, and in line with good industry practice and applicable Kenyan law. Apart from that and what the Proposal states, we give no other warranties, to the extent the law allows. Nothing in these Terms limits rights a consumer has under the Consumer Protection Act, 2012.

## 12. Liability
- Neither party limits liability for fraud, death or personal injury caused by negligence, or anything else that cannot lawfully be limited.
- Otherwise, each party's total liability arising from an engagement in any 12-month period is limited to the fees paid and payable under that engagement in that period.
- Neither party is liable for indirect or consequential loss, or for loss of profit, revenue or goodwill.
- We are not liable for losses caused by a decision your Authorised User approved at an Approval Gate, by instructions you gave, or by your own systems or third-party services you chose.
- For visitors who are not Clients, we are not liable for losses from relying on general website content.

## 13. Term and ending
- An engagement runs for the term in the Proposal. Monthly run services continue month to month after any minimum term until either party gives 30 days' written notice.
- Either party may end an engagement immediately by written notice if the other materially breaches these Terms and does not fix the breach within 30 days of being asked to.
- On ending, you pay for work done to that date, and we return or delete Client Data as set out in the [Data Processing Agreement](/legal/dpa). Sections 7, 8, 10, 12 and 15 continue to apply.

## 14. Changes to these Terms
We may update the legal documents. We change the whole set together, with one version number and effective date. Clients get at least 30 days' written notice of a material change. A change does not alter a signed Proposal unless you agree in writing.

## 15. Law and disputes
- These Terms and every document in section 3 are governed by the laws of Kenya.
- The parties will first try to resolve a dispute by good-faith negotiation between senior representatives for 30 days.
- If that fails, either party may refer it to arbitration in Nairobi by a sole arbitrator under the Arbitration Act, 1995, in English. Either party may still seek urgent relief from the courts of Kenya.
- Data Subjects keep their right to complain to the Office of the Data Protection Commissioner at any time.

## 16. General
Neither party may transfer an engagement without the other's written consent, except to a successor of its whole business. If a provision is unenforceable, the rest continues. Not enforcing a right is not a waiver of it. Notices are given in writing to the contacts in the Proposal or, for us, via {{EMAIL}}. Neither party is liable for delay caused by events beyond its reasonable control.

## 17. Contact
{{ENTITY}}, Nairobi, Kenya. Contact us via {{EMAIL}}.`,
  },

  privacy: {
    title: "Privacy Notice",
    short: "Privacy",
    nature:
      "Notice under the DPA 2019. Incorporated into the Terms of Service.",
    summary:
      "How Elans collects and uses personal data as a data controller, how long we keep it, and your rights.",
    body: `## 1. Who we are and how this notice fits
{{ENTITY}} ("**Elans**") is the **Data Controller** for Personal Data we collect through the website, our free tools, bookings and our sales and client-management process. ODPC registration: {{ODPC}}.

When we run automations for a Client, the Client is the Data Controller and we are its **Data Processor**. That processing is governed by the [Data Processing Agreement](/legal/dpa), not by this notice; ask the Client about its own privacy notice.

This notice forms part of our [Terms of Service](/legal/terms) and uses the definitions in section 2 of those Terms. Cookies and similar technologies are explained in the [Cookie Notice](/legal/cookies).

## 2. What we collect, why, and on what lawful basis
| Data | Purpose | Lawful basis (DPA 2019, s.30) |
|---|---|---|
| Assessment answers, name, work email, phone, organisation | Prepare and send your report; follow up about it | Consent |
| Contact-form and chat messages | Answer you; hand over to a person | Consent; legitimate interest in responding |
| Booking and payment records | Schedule and confirm sessions; keep accounts | Contract; legal obligation |
| Client account and Authorised User details | Provide the portal and Services | Contract |
| Marketing preferences | Send news and offers, only if you opt in separately | Consent |
| Analytics (page views, referrer, device type) | Improve the website, only if you agree | Consent |
| Security logs | Protect the website and Platform | Legitimate interest; legal obligation |

We do not collect sensitive personal data through the website. Please do not send it in forms or chat. Card details are handled by our payment provider; we never see or store them.

## 3. Children
Our Services are for organisations. We do not knowingly collect Personal Data from children. If you think we have, contact us and we will delete it.

## 4. How long we keep it
| Data | Retention |
|---|---|
| Leads who do not become clients | 24 months from last contact, then deleted |
| Chat transcripts | 12 months |
| Booking, invoice and payment records | 7 years, as tax law requires |
| Client account records | Contract term plus 7 years where tax law requires |
| Security logs | 12 months |

Client Data we process as a Data Processor is kept as set out in the [Data Processing Agreement](/legal/dpa).

## 5. Who we share it with
We share Personal Data only with:
- service providers who help us run Elans (cloud hosting and database, email, messaging, payments, AI model providers, analytics), under written contracts that protect it. AI providers may not use it to train models;
- professional advisers bound by confidentiality; and
- authorities, where the law requires it.

We do not sell Personal Data. The current list of service providers is available on request and is attached to the [Data Processing Agreement](/legal/dpa).

## 6. Transfers outside Kenya
Some providers process data outside Kenya. We only transfer Personal Data where the DPA 2019 and the Data Protection (General) Regulations, 2021 allow it, with appropriate safeguards documented for each transfer.

## 7. Security
We protect Personal Data with the measures described on our [Trust page](/trust), including encryption in transit and at rest, access controls, multi-factor authentication for staff and audit logs. If a breach is likely to put your rights at risk, we notify the Office of the Data Protection Commissioner within 72 hours and tell you without undue delay.

## 8. Automated decisions
We do not make decisions with legal or similarly significant effects about you based solely on automated processing. Assessment scores are indicative suggestions, reviewed by a person before any proposal.

## 9. Your rights
Under section 26 of the DPA 2019 you may: be informed about how your data is used; access it; object to processing; have it corrected or deleted; and, where applicable, receive it in a portable form or restrict its use. You may withdraw consent at any time without affecting earlier processing. Contact us via {{EMAIL}}. We respond within the time limits set by the Data Protection (General) Regulations, 2021.

You may also complain to the **Office of the Data Protection Commissioner** (ODPC), Kenya.

## 10. Changes
We update this notice together with the rest of the legal set, as described in section 14 of the [Terms of Service](/legal/terms).`,
  },

  cookies: {
    title: "Cookie Notice",
    short: "Cookies",
    nature: "Notice. Incorporated into the Terms of Service.",
    summary:
      "Exactly which cookies and browser storage the website uses, why, and how to change your choice.",
    body: `## 1. How this notice fits
This notice explains the cookies and similar technologies (such as browser local storage) used on the Elans website and portal. It forms part of our [Terms of Service](/legal/terms). Personal Data they involve is handled as described in our [Privacy Notice](/legal/privacy).

## 2. What we use
| Name | Type | Purpose | Lasts | Needs consent |
|---|---|---|---|---|
| elans_session | Cookie | Keeps you signed in to the client portal or staff console | Until you sign out, and at most 12 hours | No (essential) |
| elans_tenant | Cookie | Remembers that you opened the demo client portal | Until you close the browser | No (essential) |
| elans_flash | Cookie | Shows a one-time confirmation message after an action | Up to 30 seconds | No (essential) |
| elans_assessment | Local storage | Lets you resume the assessment where you left off | Until you finish or clear it | No (essential to the service you asked for) |
| elans_chat | Local storage | Keeps your chat conversation on this device | Until you clear it | No (essential to the service you asked for) |
| elans_analytics | Local storage | Remembers your analytics choice | Until you clear it | No (records your choice) |

## 3. Analytics
We use Plausible, a privacy-friendly analytics tool, **only if you agree** when asked. It sets no cookies and collects no Personal Data: it counts page views, referrers and device types in aggregate. If you decline, nothing is counted.

## 4. Advertising
We do not use advertising or cross-site tracking cookies, and we do not allow third parties to place them on our website.

## 5. Changing your choice
To change your analytics choice, clear this site's data in your browser settings; you will be asked again on your next visit. Blocking essential cookies will stop sign-in and saving your progress from working.

## 6. Changes
We update this notice whenever we add or remove a cookie, together with the rest of the legal set, as described in section 14 of the [Terms of Service](/legal/terms).`,
  },

  dpa: {
    title: "Data Processing Agreement",
    short: "Data processing",
    nature:
      "Binding agreement between Elans and each Client. Takes precedence over the Terms on Personal Data.",
    summary:
      "How Elans processes personal data on a client's behalf, as required by section 42 of the DPA 2019.",
    body: `## 1. Parties, scope and precedence
This Data Processing Agreement ("**DPA**") is between {{ENTITY}} ("**Elans**", the **Data Processor**) and each Client (the **Data Controller**). It applies whenever Elans processes Personal Data on a Client's behalf to provide the Services.

It forms part of the [Terms of Service](/legal/terms) and uses the definitions in section 2 of those Terms. On anything concerning Personal Data processed for a Client, this DPA takes precedence over the Terms. A signed Proposal may add details (for example the data region) but may only reduce Elans' obligations here if it says so expressly.

## 2. Details of the processing
| Item | Details |
|---|---|
| Subject matter | Providing the automations, AI agents, portal and support in the Proposal |
| Duration | The term of the engagement, plus the return and deletion period in section 11 |
| Nature and purpose | Collecting, reading, classifying, storing, transmitting and deleting data to run the Client's workflows |
| Types of Personal Data | Contact details, account and transaction records, messages, documents and other data the Client chooses to process |
| Data Subjects | The Client's customers, suppliers, staff and other contacts |
| Sensitive personal data | Only where the Proposal identifies it and the Client has assessed the lawful basis; health and public-sector data are assessed for in-country requirements before onboarding |

## 3. Client responsibilities
The Client confirms that it has a lawful basis for the processing, has given Data Subjects the required information, and that its instructions comply with the DPA 2019. The Client is responsible for decisions its Authorised Users take at an Approval Gate and for use of the Platform in line with the [Acceptable Use Policy](/legal/acceptable-use).

## 4. Elans' commitments
Elans will:
1. process Personal Data only on the Client's documented instructions (the Proposal, workflow designs and portal settings are instructions), and tell the Client if an instruction appears to break the law;
2. ensure everyone with access is bound by confidentiality and trained on data protection;
3. keep the security measures in section 6 in place;
4. never use Client Data to train AI models, and require the same of every sub-processor;
5. help the Client respond to Data Subject requests (section 8) and with data protection impact assessments and consultations with the ODPC;
6. notify the Client of Personal Data breaches as set out in section 7;
7. return or delete Personal Data at the end of the engagement (section 11); and
8. make available the information needed to show compliance, and allow audits under section 10.

## 5. Sub-processors
The Client authorises Elans to use the sub-processors on the list attached to each Proposal (for example cloud hosting and database, email and messaging delivery, payments and AI model providers). Elans will give at least 30 days' notice of a new sub-processor; the Client may object on reasonable data protection grounds, and if no solution is found may end the affected service without penalty. Elans imposes data protection terms on each sub-processor at least as protective as this DPA and remains responsible for them.

## 6. Security
Elans maintains appropriate technical and organisational measures, as described on the [Trust page](/trust), including: database-level isolation of each Client's data, tested automatically; encryption in transit and at rest; multi-factor authentication for staff and Client administrators; role-based access and masking of personal data by role; time-limited, audited staff access to Client accounts; secrets kept in a vault; backups with tested restores; and a Kill Switch per automation and per account.

## 7. Personal Data breaches
Elans will notify the Client without undue delay, and in any event within **48 hours** of becoming aware of a breach affecting the Client's Personal Data, so that the Client can meet the 72-hour notification duty to the ODPC under section 43 of the DPA 2019. The notice will describe the breach, the data and Data Subjects affected, likely consequences and the measures taken. Elans will keep the Client updated and support it in notifying Data Subjects where required.

## 8. Data Subject requests
Elans will pass any request it receives from a Client's Data Subject to the Client without undue delay and will not answer it directly unless instructed. The portal's Data & Privacy page lets the Client export data, track requests against deadlines and add people to the suppression list.

## 9. Transfers outside Kenya
The data region for each Client account is recorded in the Proposal. Elans transfers Personal Data outside Kenya only where sections 48 to 50 of the DPA 2019 and the Data Protection (General) Regulations, 2021 allow it, with documented safeguards, and will give the Client the transfer details it needs for its own records.

## 10. Audits
Elans will answer reasonable security questionnaires and provide evidence of the measures in section 6. Once a year, or after a breach, the Client may audit compliance on 30 days' notice, during business hours, at its own cost, by a qualified auditor bound by confidentiality, in a way that does not expose other clients' data. Elans does not currently hold SOC 2 or ISO 27001 certification.

## 11. Retention, return and deletion
- During the engagement, Personal Data is kept in line with the Client's retention schedule. Defaults: operational records for the contract term plus 7 years where tax law requires; conversations 12 months.
- When the engagement ends, the Client may export its data from the portal for 30 days. Elans then deletes it, including from backups within a further 90 days, unless the law requires it to be kept, and confirms deletion in writing on request.

## 12. Liability and term
Each party's liability under this DPA is subject to section 12 of the [Terms of Service](/legal/terms), except where the DPA 2019 does not allow it to be limited. This DPA lasts as long as Elans processes Personal Data for the Client.`,
  },

  "acceptable-use": {
    title: "Acceptable Use Policy",
    short: "Acceptable use",
    nature:
      "Binding rules for everyone using the website or Platform. Part of the Terms of Service.",
    summary:
      "What the Elans website, platform, automations and AI agents may not be used for, and what happens if they are.",
    body: `## 1. How this policy fits
This Acceptable Use Policy ("**AUP**") forms part of the [Terms of Service](/legal/terms) and uses the definitions in section 2 of those Terms. It applies to every visitor, Client and Authorised User. Clients are responsible for their Authorised Users' compliance. Breaching it may lead to suspension under section 9 of the Terms.

## 2. Messaging and customer contact
You must not use the Platform to:
- message people without a lawful basis under the DPA 2019, or keep messaging people who have opted out (the shared suppression list must not be bypassed);
- send spam, chain messages or unsolicited bulk marketing;
- harass, threaten, shame or deceive anyone, including in debt collection; contact third parties about someone's debt; or message debtors between 20:00 and 08:00 East Africa Time;
- hide that a customer is talking to an automated agent when they ask.

## 3. Decisions about people
You must not use automations or AI agents to make clinical, legal, credit, hiring, dismissal or eviction decisions without review and approval by a qualified person, or to discriminate against anyone on a ground protected by the Constitution of Kenya or other law.

## 4. Data
You must not:
- put Personal Data into the Platform without a lawful basis, or sensitive personal data without first agreeing it in your Proposal;
- send passwords, PINs or full card numbers through chat or messaging automations;
- use the Platform to collect data about people by scraping or surveillance they have not been told about.

## 5. Honesty and identity
You must not impersonate any person or organisation, create a real person's likeness or voice without their written consent, or present AI-generated content as a statement by a real person.

## 6. Security and integrity
You must not attempt to access accounts, data or systems that are not yours; probe, scan or test the Platform's security without our written permission; introduce malware; overload the Platform; or commit any offence under the Computer Misuse and Cybercrimes Act, 2018. Please report vulnerabilities to us via {{EMAIL}}.

## 7. Unlawful content
You must not use the website or Platform for anything unlawful, or to create or send content that is fraudulent, defamatory, obscene, hateful, or infringes someone else's rights.

## 8. What happens if this policy is breached
We may pause the affected automation or account using the Kill Switch, remove the content, and, where the law requires, report it to the authorities. We will tell you why and, where the risk allows, give you the chance to fix the problem first, as set out in section 9 of the [Terms of Service](/legal/terms). Serious or repeated breaches may lead to ending the engagement under section 13 of the Terms. Personal Data involved stays protected under the [Data Processing Agreement](/legal/dpa).

## 9. Reporting misuse
If you believe the Platform is being misused, including by one of our Clients, tell us via {{EMAIL}}. We will look into every report.`,
  },
};

/** Footer and legal-centre order. */
export const LEGAL_ORDER = [
  "terms",
  "privacy",
  "cookies",
  "dpa",
  "acceptable-use",
] as const;
