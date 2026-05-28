import { NextRequest, NextResponse } from 'next/server';
import { getAnthropic, HAIKU_MODEL } from '@/lib/anthropic';
import { createClient } from '@/lib/supabase/server';

/**
 * POST /api/whatsapp/parse
 * Body: { text: string }
 * Returns: { leads: ParsedLead[] }  — admin reviews + confirms before insert.
 *
 * Uses Claude Haiku — extremely cheap (~$0.001 per typical paste).
 */

type ParsedLead = {
  name: string | null;
  phone: string | null;
  location_interest: string | null;
  bhk_interest: string | null;
  budget_min: number | null;
  budget_max: number | null;
  notes: string | null;
};

const SYSTEM = `You extract real-estate leads from messy WhatsApp message text.

Input: free-form messages from a property channel partner WhatsApp group. Partners share leads as lists, paragraphs, or mixed text.

Output: a JSON array of leads. Each lead has these fields (use null when unknown, never invent):
- name: client's name (string)
- phone: Indian phone number, normalized as "+91XXXXXXXXXX" (string)
- location_interest: locality/area the client is looking in (string)
- bhk_interest: e.g. "2BHK" or "2BHK,3BHK" (string)
- budget_min: lower bound of budget in INR rupees (number)
- budget_max: upper bound of budget in INR rupees (number)
- notes: any additional useful context (string)

Rules:
- "85L" / "85 lakhs" → 8500000. "1.2 Cr" / "1.2 crore" → 12000000.
- If only one budget is given, set both min and max to it.
- Skip lines that are not leads (greetings, broadcasts, status updates).
- De-duplicate by phone number if the same lead appears twice.
- Return ONLY the JSON array. No surrounding text. No markdown fences.`;

export async function POST(req: NextRequest) {
  try {
    const supabase = createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { text } = (await req.json()) as { text: string };
    if (!text || text.length < 5) {
      return NextResponse.json({ error: 'Empty paste' }, { status: 400 });
    }
    if (text.length > 20_000) {
      return NextResponse.json({ error: 'Paste too large (max 20K chars)' }, { status: 400 });
    }

    const anthropic = getAnthropic();
    const msg = await anthropic.messages.create({
      model: HAIKU_MODEL,
      max_tokens: 4096,
      system: SYSTEM,
      messages: [{ role: 'user', content: text }],
    });

    const block = msg.content.find(b => b.type === 'text');
    if (!block || block.type !== 'text') {
      return NextResponse.json({ error: 'No response from model' }, { status: 502 });
    }

    let leads: ParsedLead[];
    try {
      // Tolerate accidental fenced output by stripping ```...```
      const raw = block.text.trim().replace(/^```(?:json)?/i, '').replace(/```$/, '').trim();
      leads = JSON.parse(raw);
      if (!Array.isArray(leads)) throw new Error('not an array');
    } catch (e) {
      return NextResponse.json({ error: 'Could not parse model output as JSON', raw: block.text }, { status: 502 });
    }

    return NextResponse.json({ leads });
  } catch (err: any) {
    console.error('whatsapp parse error', err);
    return NextResponse.json({ error: err.message || 'Internal error' }, { status: 500 });
  }
}
