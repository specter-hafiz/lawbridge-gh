import { LegalDoc } from "./legalContext";

export type RightsResponse = {
  rights: {
    bullets: { text: string; citation: string }[];
    notes: string[];
  };
  letter: {
    subject: string;
    body: string;
  };
  disclaimer: string;
  used_sources: { title: string; citation: string }[];
};

const DISCLAIMER =
  "Disclaimer: This is legal information, not legal advice. For complex matters, consult a qualified lawyer.";

function guessDomain(query: string): "rent" | "labour" | "police" | "general" {
  const q = query.toLowerCase();
  if (
    q.includes("landlord") ||
    q.includes("tenant") ||
    q.includes("rent") ||
    q.includes("deposit") ||
    q.includes("evict")
  )
    return "rent";
  if (
    q.includes("salary") ||
    q.includes("wage") ||
    q.includes("employer") ||
    q.includes("work") ||
    q.includes("termination")
  )
    return "labour";
  if (
    q.includes("police") ||
    q.includes("arrest") ||
    q.includes("detained") ||
    q.includes("custody") ||
    q.includes("cell")
  )
    return "police";
  return "general";
}

export function buildGroundedResponse(
  userQuery: string,
  docs: LegalDoc[],
): RightsResponse {
  const domain = guessDomain(userQuery);

  // Create a few grounded bullet templates. Keep it simple and consistent.
  const bullets: { text: string; citation: string }[] = [];

  const hasConstitution = docs.some((d) => d.citation.includes("Constitution"));
  const hasLabour = docs.some((d) => d.citation.includes("Labour Act"));
  const hasRent = docs.some((d) => d.citation.includes("Rent Act"));
  const hasAct29 = docs.some((d) => d.citation.includes("Act 29"));

  if (domain === "rent" && hasRent) {
    const rentCitation = docs.find((d) =>
      d.citation.includes("Rent Act"),
    )!.citation;
    bullets.push(
      {
        text: "If you are a tenant, you can challenge unfair landlord demands (like improper withholding of money or improper eviction steps) using the protections under Ghana’s tenancy rules.",
        citation: rentCitation,
      },
      {
        text: "Keep written evidence: receipts, tenancy terms, messages, and dates. This strengthens any complaint or negotiation.",
        citation: rentCitation,
      },
      {
        text: "A clear written demand letter can be your first step before escalating to the appropriate rent/complaints process.",
        citation: rentCitation,
      },
    );
  }

  if (domain === "labour" && hasLabour) {
    const labourCitation = docs.find((d) =>
      d.citation.includes("Labour Act"),
    )!.citation;
    bullets.push(
      {
        text: "An employer should not withhold agreed salary without a lawful basis. You can raise the issue formally and request a clear payment timeline.",
        citation: labourCitation,
      },
      {
        text: "Put your request in writing (date, amount owed, period owed) and keep copies.",
        citation: labourCitation,
      },
      {
        text: "If the employer refuses to resolve, you can escalate through labour dispute mechanisms.",
        citation: labourCitation,
      },
    );
  }

  if (domain === "police" && (hasConstitution || hasAct29)) {
    const constCitation =
      docs.find((d) => d.citation.includes("Constitution"))?.citation ??
      "1992 Constitution (Ghana)";
    bullets.push(
      {
        text: "Personal liberty is protected. If you are arrested/detained, you have rights that protect you from unlawful detention and unfair treatment.",
        citation: constCitation,
      },
      {
        text: "Ask calmly: 'What is the reason for my arrest?' and request that it be stated clearly.",
        citation: constCitation,
      },
    );
    if (hasAct29) {
      const act29 = docs.find((d) => d.citation.includes("Act 29"))!.citation;
      bullets.push({
        text: "Depending on what happened, certain unlawful conduct can have criminal consequences. Document names, badge numbers, time, and witnesses.",
        citation: act29,
      });
    }
  }

  // Ensure at least a few bullets even in general mode
  if (bullets.length === 0) {
    const citation = docs[0]?.citation ?? "Provided sources";
    bullets.push(
      {
        text: "Based on the provided legal excerpts, your next step is to write down the key facts: dates, amounts, names, and what exactly happened.",
        citation,
      },
      {
        text: "Use a written letter to request a fix (refund/payment/explanation) with a clear deadline.",
        citation,
      },
      {
        text: "If you share more details (dates, amounts, any written agreement), the response can be more specific while staying grounded in the sources.",
        citation,
      },
    );
  }

  const notes: string[] = [
    "If you want, reply with: (1) dates, (2) any agreement/receipt, (3) amount owed, and (4) what outcome you want.",
  ];

  const today = new Date().toISOString().slice(0, 10);

  const subject =
    domain === "rent"
      ? "Demand for Refund / Resolution of Tenancy Matter"
      : domain === "labour"
        ? "Formal Request for Outstanding Salary Payment"
        : domain === "police"
          ? "Request for Clarification and Record of Arrest/Detention"
          : "Formal Request for Resolution";

  const addressee =
    domain === "rent"
      ? "[Landlord/Agent Name]"
      : domain === "labour"
        ? "[Employer/HR Manager Name]"
        : domain === "police"
          ? "[Officer in Charge / Station Commander]"
          : "[Recipient Name]";

  const body = `Date: ${today}

To: ${addressee}
Address: [Address]

Subject: ${subject}

Dear ${domain === "labour" ? "Sir/Madam" : "Sir/Madam"},

I am writing regarding the following situation:
- Summary: ${userQuery}

I respectfully request that this matter be resolved within [5–7] business days by:
- [State exactly what you want: refund/payment/explanation/release of property/etc.]

For record-keeping, please provide a written response stating your position and the steps you will take.

Sincerely,
[Your Full Name]
[Phone Number]
[Location]
`;

  return {
    rights: { bullets, notes },
    letter: { subject, body },
    disclaimer: DISCLAIMER,
    used_sources: docs.map((d) => ({ title: d.title, citation: d.citation })),
  };
}
