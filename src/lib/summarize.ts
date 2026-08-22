import Anthropic from "@anthropic-ai/sdk";

export type SummaryLength = "short" | "medium" | "long";

const LENGTH_SPEC: Record<SummaryLength, { words: string; maxTokens: number }> = {
  short: { words: "60-100 words", maxTokens: 500 },
  medium: { words: "150-250 words", maxTokens: 900 },
  long: { words: "350-500 words", maxTokens: 1600 },
};

const MAX_INPUT_CHARS = 80000;

export async function summarizeText(text: string, length: SummaryLength): Promise<string> {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    throw new Error(
      "Missing ANTHROPIC_API_KEY on the server. Add it to .env.local (see README).",
    );
  }

  const client = new Anthropic({ apiKey });
  const { words, maxTokens } = LENGTH_SPEC[length];

  const truncated =
    text.length > MAX_INPUT_CHARS ? text.slice(0, MAX_INPUT_CHARS) : text;
  const wasTruncated = text.length > MAX_INPUT_CHARS;

  const response = await client.messages.create({
    model: "claude-opus-5",
    max_tokens: maxTokens,
    system:
      "You are a precise document summarizer. You never invent facts that aren't in the source document.",
    messages: [
      {
        role: "user",
        content: `Summarize the document below in ${words}.

Respond in this exact format:
### Summary
<a flowing paragraph summary>

### Key Points
- <point>
- <point>
(3-6 bullets capturing the essential facts, decisions, or takeaways)

Document${wasTruncated ? " (truncated to fit context limits)" : ""}:
"""
${truncated}
"""`,
      },
    ],
  });

  const textBlock = response.content.find((block) => block.type === "text");
  if (!textBlock || textBlock.type !== "text") {
    throw new Error("The model did not return a text summary.");
  }
  return textBlock.text;
}
