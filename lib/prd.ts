import { getOpenAIClient } from "@/lib/openai";

const MODEL = "gpt-4o";
const MAX_FEEDBACK_SAMPLES = 10;
const MAX_SAMPLE_CHARS = 300;
const PRD_CALL_TIMEOUT_MS = 45_000;

const PRD_SYSTEM_PROMPT = `You are a senior product manager writing a PRD snippet.
Return a JSON object — no other text.

The JSON must have this exact shape:
{
  "prd_markdown": "string"
}

The prd_markdown value must be a markdown string with exactly these sections:
## {Theme Label}

**Problem:** One concise sentence describing the user pain point.

**Users say:** 2-4 verbatim or paraphrased quotes from the feedback samples, as a markdown list.

**Proposed solution:** 2-3 sentences describing a concrete product solution.

**Success metric:** One measurable success metric (e.g., "Reduce X by Y%").

Keep it concise, specific, and actionable. No fluff.`;

interface PRDResponse {
  prd_markdown: string;
}

/**
 * Generates a PRD snippet for a feedback theme using GPT-4o.
 *
 * @param theme         - The theme with label and summary
 * @param feedbackTexts - Raw feedback texts that belong to this theme
 * @returns Markdown string for the PRD snippet
 */
export async function generatePRDSnippet(
  theme: { label: string; summary: string },
  feedbackTexts: string[]
): Promise<string> {
  const openai = getOpenAIClient();

  // Sample and truncate feedback to keep prompt manageable
  const samples = feedbackTexts
    .slice(0, MAX_FEEDBACK_SAMPLES)
    .map((text, idx) => {
      const truncated =
        text.length > MAX_SAMPLE_CHARS
          ? text.slice(0, MAX_SAMPLE_CHARS) + "…"
          : text;
      return `${idx + 1}. ${truncated}`;
    })
    .join("\n");

  const userContent = `Theme: ${theme.label}
Summary: ${theme.summary}

Feedback samples:
${samples}`;

  const response = await openai.chat.completions.create(
    {
      model: MODEL,
      response_format: { type: "json_object" },
      messages: [
        { role: "system", content: PRD_SYSTEM_PROMPT },
        { role: "user", content: userContent },
      ],
      temperature: 0.4,
    },
    { timeout: PRD_CALL_TIMEOUT_MS }
  );

  const raw = response.choices[0].message.content ?? "{}";
  const parsed = JSON.parse(raw) as PRDResponse;

  if (typeof parsed.prd_markdown !== "string") {
    throw new Error("GPT PRD response missing prd_markdown field");
  }

  return parsed.prd_markdown;
}
