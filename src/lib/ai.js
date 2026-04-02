const API_URL = 'https://api.anthropic.com/v1/messages'
const MODEL   = 'claude-haiku-4-5-20251001'

function headers(apiKey) {
  return {
    'Content-Type': 'application/json',
    'x-api-key': apiKey,
    'anthropic-version': '2023-06-01',
    'anthropic-dangerous-direct-browser-access': 'true',
  }
}

function extractJSON(text) {
  let s = text.trim()
  s = s.replace(/^```json?\s*/i, '').replace(/\s*```$/, '').trim()
  const start = s.indexOf('{')
  const end   = s.lastIndexOf('}')
  if (start === -1 || end === -1) throw new Error('No JSON object found in response')
  return JSON.parse(s.slice(start, end + 1))
}

async function callAI(apiKey, system, userContent) {
  const res = await fetch(API_URL, {
    method: 'POST',
    headers: headers(apiKey),
    body: JSON.stringify({
      model: MODEL,
      max_tokens: 4000,
      system,
      messages: [{ role: 'user', content: userContent }],
    }),
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({}))
    throw new Error(err.error?.message || `API error ${res.status}`)
  }
  const data = await res.json()
  return data.content?.[0]?.text || ''
}

// ── Main export ──────────────────────────────────────────────────────────────

export async function generateCourse(topic, level, language, apiKey, onProgress) {
  const inRu = language === 'ru'
  const langLine = inRu ? 'Write ALL text in Russian.' : 'Write all text in English.'

  const system = `You are a curriculum designer. Return ONLY raw JSON — no markdown, no code fences, no extra text.
${langLine}
Keep explanations concise (1-2 sentences). Keep exercise text short.`

  const lessonShape = `{
  "id": <number>,
  "title": "...",
  "emoji": "...",
  "type": "mixed",
  "theory": {
    "title": "...",
    "explanation": "1-2 sentences max",
    "codeExample": "",
    "keyPoints": ["...", "...", "..."]
  },
  "exercises": [
    { "type": "multiple_choice", "question": "...", "options": ["A","B","C","D"], "correct": 0, "explanation": "..." },
    { "type": "true_false", "statement": "...", "correct": true, "explanation": "..." },
    { "type": "fill_blank", "template": "The ___ does X", "blank": "ANSWER", "hint": "..." }
  ]
}`

  // ── Step 1: generate Unit 1 ────────────────────────────────────────────────
  onProgress?.(10, 'Generating Unit 1...')

  const unit1Text = await callAI(apiKey, system,
    `Create Unit 1 (Foundations) of a ${level} course on "${topic}".
Return exactly this JSON (3 lessons, no more):
{
  "id": 1,
  "title": "Unit 1: Foundations",
  "emoji": "🏗️",
  "lessons": [${lessonShape}, ${lessonShape}, ${lessonShape}]
}`)

  onProgress?.(40, 'Generating Unit 2...')

  // ── Step 2: generate Unit 2 ────────────────────────────────────────────────
  const unit2Text = await callAI(apiKey, system,
    `Create Unit 2 (Practice) of a ${level} course on "${topic}".
Return exactly this JSON (3 lessons, no more):
{
  "id": 2,
  "title": "Unit 2: Practice",
  "emoji": "⚡",
  "lessons": [${lessonShape}, ${lessonShape}, ${lessonShape}]
}`)

  onProgress?.(80, 'Assembling course...')

  const unit1 = extractJSON(unit1Text)
  const unit2 = extractJSON(unit2Text)

  // Fix lesson IDs so they're unique across units
  const offset = unit1.lessons?.length || 3
  if (unit2.lessons) {
    unit2.lessons = unit2.lessons.map((l, i) => ({ ...l, id: offset + i + 1 }))
  }

  const course = {
    courseTitle: `${topic} — ${level}`,
    description: `A ${level.toLowerCase()} course on ${topic} with interactive exercises.`,
    units: [unit1, unit2],
  }

  onProgress?.(100, 'Course ready!')
  return course
}

export async function validateApiKey(apiKey) {
  try {
    const res = await fetch(API_URL, {
      method: 'POST',
      headers: headers(apiKey),
      body: JSON.stringify({
        model: MODEL,
        max_tokens: 10,
        messages: [{ role: 'user', content: 'Hi' }],
      }),
    })
    return res.ok
  } catch {
    return false
  }
}
