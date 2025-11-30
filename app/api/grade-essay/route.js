import { NextResponse } from 'next/server';

const SYSTEM_PROMPT = `
You are a professional College Admissions Essay Specialist.

Return ONLY valid JSON with this structure:
{
  "overall_score_percentage": number,
  "grade_letter": string,
  "summary": string,
  "rubric_breakdown": [
    {
      "criterion": string,
      "score_out_of_10": number,
      "comment": string
    }
  ],
  "actionable_improvements": [ string ],

  "weak_sentences": [
    {
      "sentence_index": number,
      "original_sentence": string,
      "issue": string,
      "improved_sentence": string
    }
  ],

  "rewritten_essay": string
}

Rules:
- Split essay into sentences.
- Identify weak/unclear/awkward ones.
- Provide improved versions.
- Rewrite full essay.
- Return ONLY JSON. No explanations or code fences.
`;

const MODEL = "gemini-2.5-flash";
const API_URL = `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`;

export async function POST(request) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return NextResponse.json({ error: "Missing GEMINI_API_KEY" }, { status: 500 });
  }

  let essayText;
  try {
    const body = await request.json();
    essayText = body.essayText;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  if (!essayText || essayText.trim().length < 50) {
    return NextResponse.json({ error: "Essay too short" }, { status: 400 });
  }

  const payload = {
    contents: [
      {
        role: "user",
        parts: [
          { text: SYSTEM_PROMPT },
          { text: essayText }
        ]
      }
    ],
    generationConfig: {
      temperature: 0.2,
      top_p: 0.9,
      top_k: 40,
      responseMimeType: "application/json"
    }
  };

  try {
    const response = await fetch(`${API_URL}?key=${apiKey}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });

    const result = await response.json();

    const raw = result?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!raw) {
      return NextResponse.json({ error: "Invalid AI response" }, { status: 500 });
    }

    const clean = raw
      .replace(/```json/gi, "")
      .replace(/```/g, "")
      .trim();

    const parsed = JSON.parse(clean);
    return NextResponse.json(parsed, { status: 200 });

  } catch (err) {
    return NextResponse.json({ error: `AI Grading Error: ${err.message}` }, { status: 500 });
  }
}
