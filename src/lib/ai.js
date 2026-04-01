export async function generateCourse(topic, level, language, apiKey, onProgress) {
  const langInstruction = language === 'ru'
    ? 'Generate all content in Russian language.'
    : 'Generate all content in English language.'

  const systemPrompt = `You are a curriculum designer creating a comprehensive 10-lesson course (not 100, exactly 10 lessons for faster generation).
Generate a complete structured course in JSON format.
The course should follow Duolingo's progressive learning methodology.
Group lessons into 2 units of 5 lessons each.
Each lesson must have: title, type, theory content, and 3-5 exercises.
Return ONLY valid JSON, no markdown, no explanation, no code blocks.
${langInstruction}`

  const userPrompt = `Create a ${level} level course on: "${topic}"

Return this exact JSON structure:
{
  "courseTitle": "...",
  "description": "...",
  "units": [
    {
      "id": 1,
      "title": "Unit 1: Foundations",
      "emoji": "🏗️",
      "lessons": [
        {
          "id": 1,
          "title": "Lesson title",
          "emoji": "📊",
          "type": "mixed",
          "theory": {
            "title": "Concept name",
            "explanation": "Clear explanation with examples",
            "codeExample": "optional code snippet or empty string",
            "keyPoints": ["point 1", "point 2", "point 3"]
          },
          "exercises": [
            {
              "type": "multiple_choice",
              "question": "Question text",
              "options": ["A", "B", "C", "D"],
              "correct": 0,
              "explanation": "Why this is correct"
            },
            {
              "type": "true_false",
              "statement": "Statement here",
              "correct": true,
              "explanation": "Because..."
            },
            {
              "type": "fill_blank",
              "template": "The ___ function returns the sum",
              "blank": "SUM",
              "hint": "It adds numbers together"
            }
          ]
        }
      ]
    }
  ]
}`

  onProgress?.(10, 'Connecting to AI...')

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
      max_tokens: 8000,
      messages: [{ role: 'user', content: userPrompt }],
      system: systemPrompt,
    }),
  })

  onProgress?.(60, 'Processing AI response...')

  if (!response.ok) {
    const err = await response.json().catch(() => ({}))
    throw new Error(err.error?.message || `API error: ${response.status}`)
  }

  const data = await response.json()
  const text = data.content[0].text

  onProgress?.(80, 'Parsing course structure...')

  // Clean and parse JSON
  let jsonText = text.trim()
  if (jsonText.startsWith('```')) {
    jsonText = jsonText.replace(/^```json?\n?/, '').replace(/\n?```$/, '')
  }

  const course = JSON.parse(jsonText)
  onProgress?.(100, 'Course ready!')
  return course
}

export async function validateApiKey(apiKey) {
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
}
