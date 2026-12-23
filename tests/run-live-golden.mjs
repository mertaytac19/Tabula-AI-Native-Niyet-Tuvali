/**
 * Optional Live LLM Golden Benchmark Runner (Gemini Flash, temperature: 0)
 * Usage:
 *   GEMINI_API_KEY=your_key npm run test:golden:live
 */
import fs from 'node:fs';
import path from 'node:path';

const goldenPath = path.resolve(process.cwd(), 'tests/golden.json');
const golden = JSON.parse(fs.readFileSync(goldenPath, 'utf8'));
const apiKey = process.env.GEMINI_API_KEY;
const model = process.env.GEMINI_MODEL || 'gemini-2.5-flash';

if (!apiKey) {
  console.log(
    'GEMINI_API_KEY tanımlı değil. Offline deterministik golden testleri için `npm test` çalıştırın.'
  );
  process.exit(0);
}

let passed = 0;
for (const tc of golden.cases) {
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    model
  )}:generateContent?key=${encodeURIComponent(apiKey)}`;

  const res = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [
        {
          role: 'user',
          parts: [
            {
              text: `Return ONLY JSON with {"action":"create","widget":{"type":"countdown|todo|weather|clock|note|link|chart|pomodoro|habit","title":"...","w":4,"h":2,"accent":"terracotta","props":{}}}. Reference date: ${golden.referenceIsoDate}. Intent: ${tc.intent}`,
            },
          ],
        },
      ],
      generationConfig: {
        temperature: 0,
        responseMimeType: 'application/json',
      },
    }),
  });

  if (!res.ok) {
    console.error(`[FAIL] ${tc.id}: HTTP ${res.status}`);
    continue;
  }

  const data = await res.json();
  const raw = data?.candidates?.[0]?.content?.parts?.[0]?.text ?? '';
  try {
    const parsed = JSON.parse(raw);
    const ok = parsed?.widget?.type === tc.expectedType;
    if (ok) passed++;
    console.log(
      `[${ok ? 'PASS' : 'FAIL'}] ${tc.id}: expected=${tc.expectedType}, got=${parsed?.widget?.type}`
    );
  } catch {
    console.error(`[FAIL] ${tc.id}: Invalid JSON output`);
  }
}

console.log(`\nLive LLM Golden Score (${model}, temp=0): ${passed}/${golden.cases.length}`);
process.exit(passed === golden.cases.length ? 0 : 1);
