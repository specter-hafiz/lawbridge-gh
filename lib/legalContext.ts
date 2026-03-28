export type LegalDoc = {
  id: string;
  title: string;
  citation: string; // what you show to users
  tags: string[]; // retrieval tags
  excerpt: string; // short, judge-friendly grounding text
};

export const LEGAL_DOCS: LegalDoc[] = [
  {
    id: "const_art14",
    title: "1992 Constitution — Personal Liberty",
    citation: "1992 Constitution (Ghana), Art. 14",
    tags: ["police", "arrest", "detention", "bail", "custody", "liberty"],
    excerpt:
      "Personal liberty is protected. An arrested or detained person has rights related to lawful procedure and protections against unlawful detention.",
  },
  {
    id: "const_art17",
    title: "1992 Constitution — Equality and Freedom from Discrimination",
    citation: "1992 Constitution (Ghana), Art. 17",
    tags: ["police", "rights", "discrimination", "equality", "fairness"],
    excerpt:
      "All persons are equal before the law and should not be treated unfairly or discriminatorily.",
  },
  {
    id: "labour_act_wages",
    title: "Labour Act, 2003 (Act 651) — Wages",
    citation: "Labour Act, 2003 (Act 651) — (Wages/Payment obligations)",
    tags: [
      "work",
      "salary",
      "wages",
      "employer",
      "pay",
      "payment",
      "termination",
    ],
    excerpt:
      "Employers are expected to pay agreed wages and not withhold salary without lawful basis. Workers can raise disputes through labour processes.",
  },
  {
    id: "rent_act_deposit",
    title: "Rent Act, 1963 (Act 220) — Deposits / Rent matters",
    citation:
      "Rent Act, 1963 (Act 220) — (Tenancy/Deposit/Eviction provisions)",
    tags: [
      "rent",
      "tenant",
      "tenancy",
      "landlord",
      "deposit",
      "eviction",
      "house",
    ],
    excerpt:
      "Rent and tenancy matters (including deposits and landlord-tenant disputes) are governed by the Rent Act, with protections against improper landlord conduct.",
  },
  {
    id: "act29_unlawful_detention",
    title:
      "Criminal Offences Act, 1960 (Act 29) — Unlawful detention related offences",
    citation: "Criminal Offences Act, 1960 (Act 29) — (Selected provisions)",
    tags: ["police", "detention", "assault", "threat", "unlawful", "crime"],
    excerpt:
      "There are criminal law consequences for certain unlawful acts (including misuse of power, assault, or unlawful detention) depending on facts.",
  },
];

/**
 * Very small “retrieval” function for hackathon MVP:
 * - scores docs by tag matches
 * - returns top N
 */
