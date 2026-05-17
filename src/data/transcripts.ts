/**
 * Hardcoded synthetic sales-call transcripts used as input for the
 * CallIntel multi-agent pipeline. Each entry is intentionally short so
 * the four LangGraph agents can be observed end-to-end on a single call.
 */
export interface Transcript {
  id: string;
  company: string;
  contact: string;
  deal_value: number;
  stage: "Discovery" | "Demo" | "Proposal" | "Negotiation" | "Closed";
  transcript: string;
}

export const transcripts: Transcript[] = [
  {
    id: "CALL-001",
    company: "Notion",
    contact: "VP Sales",
    deal_value: 120000,
    stage: "Proposal",
    transcript: `
      Rep: Thanks for joining today. How did the team feel about the demo last week?
      VP Sales: Overall positive. The team liked the automation features.
      But honestly the pricing is a concern — the annual commitment is hard to sell internally right now.
      Rep: I hear you. What would make it easier to get internal approval?
      VP Sales: Flexibility on the commitment term would help. Also Salesforce is offering us a pilot.
      Rep: Understood. Can we schedule a technical deep dive for Tuesday?
      VP Sales: Yes Tuesday at 2pm works. Budget is confirmed at 120k if we can resolve the contract terms.
    `,
  },
  {
    id: "CALL-002",
    company: "Figma",
    contact: "CRO",
    deal_value: 200000,
    stage: "Negotiation",
    transcript: `
      Rep: Great to connect again. Where are we on the legal review?
      CRO: Legal is almost done. Should wrap up by end of week.
      Rep: And the board approval?
      CRO: Already done. Budget is locked at 200k.
      We want to move fast — can we target signing by Friday?
      Rep: Absolutely. I'll have contracts ready tomorrow.
      CRO: Perfect. No other vendors in consideration. You're our choice.
    `,
  },
  {
    id: "CALL-003",
    company: "Rippling",
    contact: "Head of Marketing",
    deal_value: 80000,
    stage: "Demo",
    transcript: `
      Rep: Thanks for taking the call. We haven't connected in a while.
      Head of Marketing: Yeah sorry about that. Things got busy internally.
      Rep: No worries. Where does the evaluation stand?
      Head of Marketing: Honestly HubSpot did a really good demo last week.
      We're leaning that way. Budget hasn't been approved yet either.
      Rep: What would it take to get back in consideration?
      Head of Marketing: Not sure. I'd need to see something different.
      Rep: Can I send you a comparison doc?
      Head of Marketing: Sure go ahead.
    `,
  },
  {
    id: "CALL-004",
    company: "Linear",
    contact: "CEO",
    deal_value: 60000,
    stage: "Discovery",
    transcript: `
      CEO: We're spending way too much time on manual research.
      Our sales team of 50 reps wastes 40 percent of their day on this.
      Rep: That's exactly the problem we solve. What does your current process look like?
      CEO: Mostly Google searches and LinkedIn. No automation at all.
      Rep: What would success look like in 90 days?
      CEO: Reps spending less than 10 percent of time on research.
      Rep: We can do that. What's your timeline for a decision?
      CEO: We want something in place by Q3. Budget is around 60k.
      Rep: Perfect. Let me put together a proposal.
      CEO: Looking forward to it.
    `,
  },
  {
    id: "CALL-005",
    company: "Brex",
    contact: "CFO",
    deal_value: 300000,
    stage: "Negotiation",
    transcript: `
      CFO: We've reviewed the contract. A few redlines but nothing major.
      Rep: Great — what are the main points?
      CFO: Data residency clause and liability cap. Standard stuff.
      Rep: We can work with that. How does the timeline look?
      CFO: We want to close this quarter. Board has approved the budget at 300k.
      Rep: We'll match your timeline. I'll get legal on the redlines today.
      CFO: No other vendors. You're the clear choice for us.
      Rep: Excited to get started.
    `,
  },
];

export function getTranscriptById(id: string): Transcript | undefined {
  return transcripts.find((t) => t.id === id);
}
