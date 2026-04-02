export async function generateCourse(topic, level, language, apiKey, onProgress) {
  const langInstruction = language === 'ru'
    ? 'Generate ALL content in Russian language only.'
    : 'Generate all content in English language.'

  const systemPrompt = `You are a curriculum designer. Generate a structured 6-lesson course as valid JSON.
Return ONLY the raw JSON object — no markdown, no code fences, no explanation, no text before or after.
${langInstruction}`

  const userPrompt = `Create a ${level} level course on: "${topic}"

Return exactly this JSON structure (2 units, 3 lessons each, 3 exercises per lesson — keep content concise):
{
  "courseTitle": "...",
  "description": "...",
  "units": [
    {
      "id": 1,
      "title": "Unit 1 title",
      "emoji": "🏗️",
      "lessons": [
        {
          "id": 1,
          "title": "Lesson title",
          "emoji": "📊",
          "type": "mixed",
          "theory": {
            "title": "Concept name",
            "explanation": "Clear explanation (2-3 sentences)",
            "codeExample": "",
            "keyPoints": ["point 1", "point 2", "point 3"]
          },
          "exercises": [
            {
              "type": "multiple_choice",
              "question": "Question?",
              "options": ["A", "B", "C", "D"],
              "correct": 0,
              "explanation": "Why A is correct"
            },
            {
              "type": "true_false",
              "statement": "Statement here",
              "correct": true,
              "explanation": "Because..."
            },
            {
              "type": "fill_blank",
              "template": "The ___ function does X",
              "blank": "ANSWER",
              "hint": "Short hint"
            }
          ]
        }
      ]
    }
  ]
}`

  onProgress?.(10, 'Connecting to AI...')

  let response
  try {
    response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01',
        'anthropic-dangerous-direct-browser-access': 'true',
      },
      body: JSON.stringify({
        model: 'claude-haiku-4-5-20251001',
        max_tokens: 6000,
        system: systemPrompt,
        messages: [{ role: 'user', content: userPrompt }],
      }),
    })
  } catch (networkErr) {
    throw new Error('Network error — check your internet connection')
  }

  onProgress?.(60, 'Processing AI response...')

  if (!response.ok) {
    const err = await response.json().catch(() => ({}))
    throw new Error(err.error?.message || `API error ${response.status}`)
  }

  const data = await response.json()
  const text = data.content?.[0]?.text || ''

  onProgress?.(80, 'Parsing course structure...')

  // Strip any markdown code fences the model may have added
  let jsonText = text.trim()
  jsonText = jsonText.replace(/^```json?\s*/i, '').replace(/\s*```$/, '').trim()

  // Find the outermost JSON object in case there's stray text
  const start = jsonText.indexOf('{')
  const end = jsonText.lastIndexOf('}')
  if (start === -1 || end === -1) {
    throw new Error('AI returned invalid response — please try again')
  }
  jsonText = jsonText.slice(start, end + 1)

  let course
  try {
    course = JSON.parse(jsonText)
  } catch {
    throw new Error('Failed to parse course JSON — please try again')
  }

  if (!course.units || course.units.length === 0) {
    throw new Error('Course structure is empty — please try again')
  }

  onProgress?.(100, 'Course ready!')
  return course
}

export async function validateApiKey(apiKey) {
  try {
    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01',
        'anthropic-dangerous-direct-browser-access': 'true',
      },
      body: JSON.stringify({
        model: 'claude-haiku-4-5-20251001',
        max_tokens: 10,
        messages: [{ role: 'user', content: 'Hi' }],
      }),
    })
    return response.ok
  } catch {
    return false
  }
}
