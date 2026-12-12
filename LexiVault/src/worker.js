const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, X-User-Pin',
};

const DAY_MS = 24 * 60 * 60 * 1000;

function jsonResponse(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json',
      ...CORS_HEADERS,
    },
  });
}

function normalizeUser(username) {
  return String(username || '').trim().toLowerCase().replace(/[^a-z0-9_-]/g, '');
}

function normalizeWord(word) {
  return String(word || '').trim().toLowerCase();
}

async function hashPin(pin) {
  const clean = String(pin || '').trim();
  if (!clean) return '';
  const data = new TextEncoder().encode(clean);
  const digest = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(digest)).map((b) => b.toString(16).padStart(2, '0')).join('');
}

async function verifyPin(userData, pin) {
  if (!userData.pinHash) return true;
  const provided = await hashPin(pin);
  return provided === userData.pinHash;
}

async function getUserData(kv, username) {
  const key = `user:${username}`;
  const raw = await kv.get(key);
  if (!raw) {
    return { history: [], bookmarks: [], pinHash: '', srs: {} };
  }
  try {
    const parsed = JSON.parse(raw);
    return {
      history: Array.isArray(parsed.history) ? parsed.history : [],
      bookmarks: Array.isArray(parsed.bookmarks) ? parsed.bookmarks : [],
      pinHash: String(parsed.pinHash || ''),
      srs: parsed.srs && typeof parsed.srs === 'object' ? parsed.srs : {},
    };
  } catch {
    return { history: [], bookmarks: [], pinHash: '', srs: {} };
  }
}

async function saveUserData(kv, username, data) {
  await kv.put(`user:${username}`, JSON.stringify(data));
}

function computeNextSrs(prev, rating) {
  const now = Date.now();
  const prevReps = Number(prev?.reps) || 0;
  const prevInterval = Number(prev?.interval) || 0;
  let ease = Number(prev?.ease) || 2.5;
  let lapses = Number(prev?.lapses) || 0;
  let reps = prevReps;
  let interval = prevInterval;

  if (rating === 'again') {
    reps = 0;
    interval = 0;
    lapses += 1;
    ease = Math.max(1.3, ease - 0.2);
    return {
      interval,
      ease: Number(ease.toFixed(2)),
      reps,
      lapses,
      lastReviewed: now,
      dueAt: now + 10 * 60 * 1000,
    };
  }

  if (rating === 'hard') {
    reps = Math.max(1, prevReps);
    interval = prevInterval > 0 ? Math.max(1, Math.round(prevInterval * 1.2)) : 1;
    ease = Math.max(1.3, ease - 0.15);
  } else if (rating === 'easy') {
    reps = prevReps + 1;
    if (prevReps === 0) interval = 4;
    else if (prevReps === 1) interval = 7;
    else interval = Math.max(4, Math.round(prevInterval * ease * 1.3));
    ease = Math.min(3.0, ease + 0.15);
  } else {
    // 'good'
    reps = prevReps + 1;
    if (prevReps === 0) interval = 1;
    else if (prevReps === 1) interval = 3;
    else interval = Math.max(2, Math.round(prevInterval * ease));
  }

  return {
    interval,
    ease: Number(ease.toFixed(2)),
    reps,
    lapses,
    lastReviewed: now,
    dueAt: now + interval * DAY_MS,
  };
}

async function callGeminiJson(apiKey, prompt) {
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent?key=${encodeURIComponent(apiKey)}`;
  const res = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: {
        responseMimeType: 'application/json',
        temperature: 0.25,
      },
    }),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Gemini API error (${res.status}): ${errText}`);
  }

  const payload = await res.json();
  const text = payload?.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!text) {
    throw new Error('Empty response from Gemini API');
  }
  return JSON.parse(text);
}

async function fetchGeminiDefinition(apiKey, word, languageHint, synonymCount = 4, exampleCount = 3) {
  const synN = Math.min(6, Math.max(2, Number(synonymCount) || 4));
  const exN = Math.min(5, Math.max(1, Number(exampleCount) || 3));
  const hintClause =
    languageHint && languageHint !== 'Auto'
      ? `The user selected "${languageHint}" as a hint, but verify and detect the true language of the word.`
      : 'Automatically detect the true language of the word (e.g., English, German, French, Spanish, Italian, Portuguese, Bengali, Hindi, Japanese, Korean, Arabic, Russian, Chinese, etc.).';

  const prompt = `You are a precise multilingual dictionary API.
Analyze the input word: "${word}".
${hintClause}

Rules:
1. Check if "${word}" is a real word, loanword, compound, or recognized proper noun / given name (e.g., "Soumodip", "Tokyo", "Schadenfreude") in its detected language. If it is a real proper noun or name, set "valid" to true, "partOfSpeech" to "proper noun", and explain its meaning, origin/etymology, and usage. ONLY set "valid" to false if it is gibberish (e.g., "asdfgh") or clearly misspelled (e.g., "beautifl"). When "valid" is false, "suggestion" MUST be ONLY the single corrected word (e.g., "beautiful") or "" if none—never a full sentence.
2. If valid is true:
   - "word": canonical casing of the word.
   - "language": exact language name in English.
   - "partOfSpeech": e.g., "noun", "verb", "adjective", "adverb", "phrase", "proper noun".
   - "ipa": IPA phonetic transcription.
   - "etymology": rich 2-3 sentence word origin, root language(s), and historical evolution.
   - "definition": clear, elaborate primary definition in 25 to 45 words explaining core meaning, nuance, and register (e.g., formal, literary, everyday).
   - "usageNote": practical 1-2 sentence note on tone, common collocations, grammar patterns, or how it differs from close synonyms.
   - "meanings": array of 1 to 4 distinct numbered senses (covering different parts of speech or nuances if applicable), each with { "partOfSpeech": string, "definition": string (15-30 words), "example": string }.
   - "synonyms": an array of ${synN} accurate synonyms.
   - "examples": an array of ${exN} vivid, natural sentences showing the word used in varied contexts.
   - "example": the primary example sentence.

Return ONLY valid JSON matching this schema:
{
  "valid": boolean,
  "word": string,
  "language": string,
  "partOfSpeech": string,
  "ipa": string,
  "etymology": string,
  "definition": string,
  "usageNote": string,
  "meanings": [{ "partOfSpeech": string, "definition": string, "example": string }],
  "synonyms": string[],
  "examples": string[],
  "example": string,
  "suggestion": string
}`;

  const parsed = await callGeminiJson(apiKey, prompt);
  const meanings = Array.isArray(parsed.meanings)
    ? parsed.meanings.slice(0, 4).map((m) => ({
        partOfSpeech: String(m?.partOfSpeech || '').trim(),
        definition: String(m?.definition || '').trim(),
        example: String(m?.example || '').trim(),
      })).filter((m) => m.definition)
    : [];

  return {
    valid: Boolean(parsed.valid),
    richVersion: 2,
    word: String(parsed.word || word).trim(),
    language: String(parsed.language || 'Unknown').trim(),
    partOfSpeech: String(parsed.partOfSpeech || '').trim(),
    ipa: String(parsed.ipa || '').trim(),
    etymology: String(parsed.etymology || '').trim(),
    definition: String(parsed.definition || meanings[0]?.definition || '').trim(),
    usageNote: String(parsed.usageNote || '').trim(),
    meanings,
    synonyms: Array.isArray(parsed.synonyms) ? parsed.synonyms.slice(0, synN).map(String) : [],
    examples: Array.isArray(parsed.examples)
      ? parsed.examples.slice(0, exN).map((e) => String(e || '').trim()).filter(Boolean)
      : (parsed.example ? [String(parsed.example).trim()] : []),
    example: String(parsed.example || (Array.isArray(parsed.examples) && parsed.examples[0]) || meanings[0]?.example || '').trim(),
    suggestion: String(parsed.suggestion || '').trim(),
    updatedAt: Date.now(),
  };
}

async function fetchGeminiPhrase(apiKey, phrase, languageHint, exampleCount = 3) {
  const exN = Math.min(5, Math.max(1, Number(exampleCount) || 3));
  const hintClause =
    languageHint && languageHint !== 'Auto'
      ? `Language hint: "${languageHint}" (verify automatically).`
      : 'Automatically detect the language of the phrase or idiom.';

  const prompt = `You are a multilingual phrase, idiom, and expression expert.
Analyze the phrase: "${phrase}".
${hintClause}

Return ONLY valid JSON matching this schema:
{
  "valid": boolean,
  "word": string,
  "language": string,
  "partOfSpeech": "phrase",
  "ipa": string,
  "literalMeaning": string,
  "definition": string,
  "usageNote": string,
  "etymology": string,
  "synonyms": string[],
  "examples": string[],
  "example": string,
  "suggestion": string
}
Where:
- "definition" gives a thorough 25-45 word explanation of the real/idiomatic meaning, nuance, and when native speakers use it.
- "usageNote" gives 1-2 sentences on register (formal/casual/slang), cultural context, or common variations.
- "literalMeaning" gives the word-for-word translation if non-English or idiomatic (or empty string if straightforward).
- "synonyms" lists 3-4 equivalent expressions.
- "examples" lists ${exN} natural sentences using this phrase.`;

  const parsed = await callGeminiJson(apiKey, prompt);
  return {
    valid: parsed.valid !== false,
    isPhrase: true,
    richVersion: 2,
    word: String(parsed.word || phrase).trim(),
    language: String(parsed.language || 'Detected').trim(),
    partOfSpeech: 'phrase',
    ipa: String(parsed.ipa || '').trim(),
    literalMeaning: String(parsed.literalMeaning || '').trim(),
    definition: String(parsed.definition || '').trim(),
    usageNote: String(parsed.usageNote || '').trim(),
    etymology: String(parsed.etymology || '').trim(),
    synonyms: Array.isArray(parsed.synonyms) ? parsed.synonyms.slice(0, 4).map(String) : [],
    examples: Array.isArray(parsed.examples)
      ? parsed.examples.slice(0, exN).map((e) => String(e || '').trim()).filter(Boolean)
      : (parsed.example ? [String(parsed.example).trim()] : []),
    example: String(parsed.example || (Array.isArray(parsed.examples) && parsed.examples[0]) || '').trim(),
    suggestion: String(parsed.suggestion || '').trim(),
    updatedAt: Date.now(),
  };
}

async function fetchGeminiTranslation(apiKey, text, sourceHint, targetLanguage) {
  const srcClause =
    sourceHint && sourceHint !== 'Auto'
      ? `Source language hint: "${sourceHint}" (verify automatically).`
      : 'Automatically detect the source language.';

  const prompt = `You are a precise multilingual translator.
Translate the following text into ${targetLanguage}:
"${text}"
${srcClause}

Return ONLY valid JSON matching this schema:
{
  "sourceText": string,
  "sourceLanguage": string,
  "targetLanguage": string,
  "translatedText": string,
  "pronunciation": string,
  "note": string
}`;

  const parsed = await callGeminiJson(apiKey, prompt);
  return {
    sourceText: String(parsed.sourceText || text).trim(),
    sourceLanguage: String(parsed.sourceLanguage || 'Detected').trim(),
    targetLanguage: String(parsed.targetLanguage || targetLanguage).trim(),
    translatedText: String(parsed.translatedText || '').trim(),
    pronunciation: String(parsed.pronunciation || '').trim(),
    note: String(parsed.note || '').trim(),
    updatedAt: Date.now(),
  };
}

async function fetchGeminiFollowUp(apiKey, word, definition, question) {
  const prompt = `You are a helpful language tutor.
The user is viewing the word/phrase "${word}" (definition: "${definition || ''}").
Answer their follow-up question concisely in 2 to 4 clear sentences:
"${question}"

Return ONLY valid JSON: { "answer": string }`;

  const parsed = await callGeminiJson(apiKey, prompt);
  return String(parsed.answer || '').trim();
}

async function fetchGeminiQuizBatch(apiKey, items, mode) {
  const modeDesc =
    mode === 'context'
      ? 'contextual scenario quiz where the sentence describes a realistic situation and the learner chooses which word/phrase (or meaning) best fits the scenario'
      : 'fill-in-the-blank sentence quiz where the target word/phrase is replaced with "_____" in a natural sentence';

  const wordListText = items
    .map((it, idx) => `${idx + 1}. "${it.word}" (${it.language || 'Unknown'})${it.definition ? ` — ${it.definition}` : ''}`)
    .join('\n');

  const prompt = `You are an adaptive vocabulary quiz generator.
Create a ${modeDesc} for each of the following saved vocabulary items:
${wordListText}

Rules for EVERY item:
- "word": exact target word/phrase from the list.
- "sentence": natural, vivid sentence (12-22 words). For fill-in-the-blank, replace the target word with "_____" (never leak the answer inside the sentence). For context mode, write a contextual sentence using "_____" or asking which word best fits the described scenario.
- "hint": short clue (part of speech + brief 4-8 word meaning cue, without revealing the word itself).
- "options": array of EXACTLY 4 plausible choices in the same language and part of speech, including the exact "answer" and 3 strong distractors.
- "answer": the exact target word/phrase (matching one of the 4 options character-for-character).
- "explanation": concise 1-sentence explanation of why the answer fits.

Return ONLY valid JSON:
{
  "questions": [
    {
      "word": string,
      "sentence": string,
      "hint": string,
      "options": string[],
      "answer": string,
      "explanation": string
    }
  ]
}`;

  const parsed = await callGeminiJson(apiKey, prompt);
  const questions = Array.isArray(parsed.questions) ? parsed.questions : [];
  return questions.map((q) => {
    const answer = String(q?.answer || q?.word || '').trim();
    let opts = Array.isArray(q?.options) ? q.options.map((o) => String(o || '').trim()).filter(Boolean) : [];
    if (!opts.includes(answer) && answer) {
      opts = [answer, ...opts.slice(0, 3)];
    }
    return {
      word: String(q?.word || answer).trim(),
      key: normalizeWord(q?.word || answer),
      mode,
      sentence: String(q?.sentence || '').trim(),
      hint: String(q?.hint || '').trim(),
      options: opts.slice(0, 4),
      answer,
      explanation: String(q?.explanation || '').trim(),
      updatedAt: Date.now(),
    };
  }).filter((q) => q.word && q.sentence && q.options.length >= 2);
}

export default {
  async fetch(request, env) {
    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: CORS_HEADERS });
    }

    const url = new URL(request.url);

    try {
      if (url.pathname === '/api/health') {
        return jsonResponse({ ok: true, service: 'lexivault-worker' });
      }

      if (url.pathname === '/api/sync' && request.method === 'GET') {
        const username = normalizeUser(url.searchParams.get('username'));
        if (!username) {
          return jsonResponse({ error: 'Valid username is required' }, 400);
        }

        const pin = request.headers.get('X-User-Pin') || url.searchParams.get('pin') || '';
        const userData = await getUserData(env.LEXIVAULT_KV, username);
        if (!(await verifyPin(userData, pin))) {
          return jsonResponse({ error: 'PIN required or incorrect for this username', pinRequired: true }, 401);
        }
        if (pin && !userData.pinHash && userData.history.length === 0 && userData.bookmarks.length === 0) {
          userData.pinHash = await hashPin(pin);
          const seenHist = new Set(userData.history.map((h) => normalizeWord(h.word)));
        incomingHistory.forEach((h) => {
          const w = String(h?.word || h || '').trim();
          const nw = normalizeWord(w);
          if (w && !seenHist.has(nw)) {
            seenHist.add(nw);
            userData.history.push({
              word: w,
              key: nw,
              language: String(h?.language || 'Unknown').trim(),
              timestamp: Number(h?.timestamp) || Date.now(),
            });
          }
        });

        userData.srs = { ...incomingSrs, ...(userData.srs || {}) };

        await saveUserData(env.LEXIVAULT_KV, username, userData);
        }

        const uniqueWords = Array.from(
          new Set([
            ...userData.history.map((h) => normalizeWord(h.word)),
            ...userData.bookmarks.map((b) => normalizeWord(b.word)),
          ])
        );

        const definitions = {};
        await Promise.all(
          uniqueWords.map(async (w) => {
            const defRaw = await env.LEXIVAULT_KV.get(`def:${w}`);
            if (defRaw) {
              try {
                definitions[w] = JSON.parse(defRaw);
              } catch {
                // ignore
              }
            }
          })
        );

        return jsonResponse({
          username,
          hasPin: Boolean(userData.pinHash),
          history: userData.history,
          bookmarks: userData.bookmarks,
          srs: userData.srs || {},
          definitions,
        });
      }

      if (url.pathname === '/api/pin' && request.method === 'POST') {
        const body = await request.json();
        const username = normalizeUser(body.username);
        const currentPin = String(body.currentPin || '');
        const newPin = String(body.newPin || '').trim();

        if (!username) {
          return jsonResponse({ error: 'Username is required' }, 400);
        }

        const userData = await getUserData(env.LEXIVAULT_KV, username);
        if (!(await verifyPin(userData, currentPin))) {
          return jsonResponse({ error: 'Current PIN is incorrect' }, 401);
        }

        userData.pinHash = newPin ? await hashPin(newPin) : '';
        await saveUserData(env.LEXIVAULT_KV, username, userData);
        return jsonResponse({ ok: true, hasPin: Boolean(userData.pinHash) });
      }

      if (url.pathname === '/api/srs' && request.method === 'POST') {
        const body = await request.json();
        const username = normalizeUser(body.username);
        const rawWord = String(body.word || '').trim();
        const normWord = normalizeWord(rawWord);
        const rating = String(body.rating || 'good').toLowerCase();

        if (!username || !normWord) {
          return jsonResponse({ error: 'Username and word are required' }, 400);
        }

        const pin = request.headers.get('X-User-Pin') || body.pin || '';
        const userData = await getUserData(env.LEXIVAULT_KV, username);
        if (!(await verifyPin(userData, pin))) {
          return jsonResponse({ error: 'PIN required or incorrect for this username', pinRequired: true }, 401);
        }

        const nextEntry = computeNextSrs(userData.srs?.[normWord], rating);
        userData.srs = { ...(userData.srs || {}), [normWord]: nextEntry };
        await saveUserData(env.LEXIVAULT_KV, username, userData);

        return jsonResponse({ ok: true, word: normWord, entry: nextEntry, srs: userData.srs });
      }

      if (url.pathname === '/api/quiz' && request.method === 'POST') {
        const body = await request.json();
        const username = normalizeUser(body.username);
        const mode = body.mode === 'context' ? 'context' : 'fill-blank';
        const count = Math.min(12, Math.max(1, Number(body.count) || 8));
        const forceRefresh = Boolean(body.forceRefresh);
        const now = Date.now();

        let sourceWords = [];
        let srsMap = {};

        if (username) {
          const pin = request.headers.get('X-User-Pin') || body.pin || '';
          const userData = await getUserData(env.LEXIVAULT_KV, username);
          if (!(await verifyPin(userData, pin))) {
            return jsonResponse({ error: 'PIN required or incorrect for this username', pinRequired: true }, 401);
          }
          srsMap = userData.srs || {};
          sourceWords = userData.bookmarks.map((b) => ({
            word: b.word,
            key: normalizeWord(b.word),
            language: b.language || 'Unknown',
          }));
        }

        if (sourceWords.length === 0 && Array.isArray(body.words)) {
          sourceWords = body.words.map((w) => ({
            word: String(w?.word || w || '').trim(),
            key: normalizeWord(w?.word || w || ''),
            language: String(w?.language || 'Unknown'),
          })).filter((w) => w.word);
        }

        if (sourceWords.length === 0) {
          return jsonResponse({ questions: [], dueCount: 0 });
        }

        // Prioritize due words first, then never-reviewed, then future-due
        const sorted = [...sourceWords].sort((a, b) => {
          const sa = srsMap[a.key];
          const sb = srsMap[b.key];
          const dueA = !sa ? 0 : (sa.dueAt <= now ? 1 : 2);
          const dueB = !sb ? 0 : (sb.dueAt <= now ? 1 : 2);
          if (dueA !== dueB) return dueA - dueB;
          return (sa?.dueAt || 0) - (sb?.dueAt || 0);
        });

        const dueCount = sorted.filter((w) => !srsMap[w.key] || srsMap[w.key].dueAt <= now).length;
        const selected = sorted.slice(0, count);

        const cachedQuestions = [];
        const missingItems = [];

        await Promise.all(
          selected.map(async (item) => {
            if (!forceRefresh) {
              const qRaw = await env.LEXIVAULT_KV.get(`quiz:${mode}:${item.key}`);
              if (qRaw) {
                try {
                  const parsedQ = JSON.parse(qRaw);
                  if (parsedQ && parsedQ.sentence && Array.isArray(parsedQ.options) && parsedQ.options.length >= 2) {
                    cachedQuestions.push({ ...parsedQ, language: item.language, srs: srsMap[item.key] || null });
                    return;
                  }
                } catch {
                  // ignore
                }
              }
            }
            let defSummary = '';
            const defRaw = await env.LEXIVAULT_KV.get(`def:${item.key}`);
            if (defRaw) {
              try {
                const d = JSON.parse(defRaw);
                defSummary = d?.definition || '';
              } catch {
                // ignore
              }
            }
            missingItems.push({ ...item, definition: defSummary });
          })
        );

        let generated = [];
        if (missingItems.length > 0) {
          if (!env.GEMINI_API_KEY) {
            return jsonResponse({ error: 'GEMINI_API_KEY secret is not configured on Worker' }, 500);
          }
          generated = await fetchGeminiQuizBatch(env.GEMINI_API_KEY, missingItems, mode);
          await Promise.all(
            generated.map(async (q) => {
              const lang = missingItems.find((m) => m.key === q.key)?.language || 'Unknown';
              q.language = lang;
              await env.LEXIVAULT_KV.put(`quiz:${mode}:${q.key}`, JSON.stringify(q));
              q.srs = srsMap[q.key] || null;
            })
          );
        }

        const byKey = new Map();
        [...cachedQuestions, ...generated].forEach((q) => {
          byKey.set(q.key, q);
        });
        const orderedQuestions = selected
          .map((item) => byKey.get(item.key))
          .filter(Boolean);

        return jsonResponse({ questions: orderedQuestions, dueCount });
      }

      if (url.pathname === '/api/lookup' && request.method === 'POST') {
        const body = await request.json();
        const username = normalizeUser(body.username);
        const rawWord = String(body.word || '').trim();
        const normWord = normalizeWord(rawWord);
        const languageHint = String(body.languageHint || 'Auto');
        const synonymCount = Number(body.synonymCount) || 4;
        const exampleCount = Number(body.exampleCount) || 3;
        const forceRefresh = Boolean(body.forceRefresh);

        if (!normWord) {
          return jsonResponse({ error: 'Word is required' }, 400);
        }

        let definition = null;
        if (!forceRefresh) {
          const cachedRaw = await env.LEXIVAULT_KV.get(`def:${normWord}`);
          if (cachedRaw) {
            try {
              const parsedCache = JSON.parse(cachedRaw);
              if (
                parsedCache &&
                Number(parsedCache.richVersion) >= 2 &&
                (parsedCache.ipa || parsedCache.etymology) &&
                Array.isArray(parsedCache.examples) &&
                parsedCache.examples.length >= Math.min(exampleCount, 3) &&
                Array.isArray(parsedCache.synonyms) &&
                parsedCache.synonyms.length >= Math.min(synonymCount, 4)
              ) {
                definition = parsedCache;
              }
            } catch {
              definition = null;
            }
          }
        }

        if (!definition) {
          if (!env.GEMINI_API_KEY) {
            return jsonResponse({ error: 'GEMINI_API_KEY secret is not configured on Worker' }, 500);
          }
          definition = await fetchGeminiDefinition(env.GEMINI_API_KEY, rawWord, languageHint, synonymCount, exampleCount);
          if (definition.valid) {
            await env.LEXIVAULT_KV.put(`def:${normWord}`, JSON.stringify(definition));
          }
        }

        let history = null;
        if (definition.valid && username) {
          const pin = request.headers.get('X-User-Pin') || body.pin || '';
          const userData = await getUserData(env.LEXIVAULT_KV, username);
          if (!(await verifyPin(userData, pin))) {
            return jsonResponse({ error: 'PIN required or incorrect for this username', definition, pinRequired: true }, 401);
          }
          const entry = {
            word: definition.word,
            key: normWord,
            language: definition.language,
            timestamp: Date.now(),
          };
          userData.history = [
            entry,
            ...userData.history.filter((h) => normalizeWord(h.word) !== normWord),
          ];
          await saveUserData(env.LEXIVAULT_KV, username, userData);
          history = userData.history;
        }

        return jsonResponse({ definition, history });
      }

      if (url.pathname === '/api/phrase' && request.method === 'POST') {
        const body = await request.json();
        const username = normalizeUser(body.username);
        const rawPhrase = String(body.phrase || '').trim();
        const normPhrase = normalizeWord(rawPhrase);
        const languageHint = String(body.languageHint || 'Auto');
        const exampleCount = Number(body.exampleCount) || 3;
        const forceRefresh = Boolean(body.forceRefresh);

        if (!normPhrase) {
          return jsonResponse({ error: 'Phrase is required' }, 400);
        }

        let definition = null;
        if (!forceRefresh) {
          const cachedRaw = await env.LEXIVAULT_KV.get(`def:${normPhrase}`);
          if (cachedRaw) {
            try {
              const parsed = JSON.parse(cachedRaw);
              if (
                parsed &&
                parsed.isPhrase &&
                Number(parsed.richVersion) >= 2 &&
                Array.isArray(parsed.examples) &&
                parsed.examples.length >= Math.min(exampleCount, 3)
              ) {
                definition = parsed;
              }
            } catch {
              definition = null;
            }
          }
        }

        if (!definition) {
          if (!env.GEMINI_API_KEY) {
            return jsonResponse({ error: 'GEMINI_API_KEY secret is not configured on Worker' }, 500);
          }
          definition = await fetchGeminiPhrase(env.GEMINI_API_KEY, rawPhrase, languageHint, exampleCount);
          if (definition.valid) {
            await env.LEXIVAULT_KV.put(`def:${normPhrase}`, JSON.stringify(definition));
          }
        }

        let history = null;
        if (definition.valid && username) {
          const pin = request.headers.get('X-User-Pin') || body.pin || '';
          const userData = await getUserData(env.LEXIVAULT_KV, username);
          if (!(await verifyPin(userData, pin))) {
            return jsonResponse({ error: 'PIN required or incorrect for this username', definition, pinRequired: true }, 401);
          }
          const entry = {
            word: definition.word,
            key: normPhrase,
            language: definition.language,
            timestamp: Date.now(),
          };
          userData.history = [
            entry,
            ...userData.history.filter((h) => normalizeWord(h.word) !== normPhrase),
          ];
          await saveUserData(env.LEXIVAULT_KV, username, userData);
          history = userData.history;
        }

        return jsonResponse({ definition, history });
      }

      if (url.pathname === '/api/ask' && request.method === 'POST') {
        const body = await request.json();
        const word = String(body.word || '').trim();
        const definition = String(body.definition || '').trim();
        const question = String(body.question || '').trim();

        if (!word || !question) {
          return jsonResponse({ error: 'Word and question are required' }, 400);
        }
        if (!env.GEMINI_API_KEY) {
          return jsonResponse({ error: 'GEMINI_API_KEY secret is not configured on Worker' }, 500);
        }
        const answer = await fetchGeminiFollowUp(env.GEMINI_API_KEY, word, definition, question);
        return jsonResponse({ answer });
      }

      if (url.pathname === '/api/translate' && request.method === 'POST') {
        const body = await request.json();
        const text = String(body.text || '').trim();
        const sourceHint = String(body.sourceHint || 'Auto');
        const targetLanguage = String(body.targetLanguage || 'English').trim();

        if (!text) {
          return jsonResponse({ error: 'Text to translate is required' }, 400);
        }

        const cacheKey = `tr:${normalizeWord(targetLanguage)}:${normalizeWord(text)}`;
        let translation = null;
        const cachedRaw = await env.LEXIVAULT_KV.get(cacheKey);
        if (cachedRaw) {
          try {
            translation = JSON.parse(cachedRaw);
          } catch {
            translation = null;
          }
        }

        if (!translation) {
          if (!env.GEMINI_API_KEY) {
            return jsonResponse({ error: 'GEMINI_API_KEY secret is not configured on Worker' }, 500);
          }
          translation = await fetchGeminiTranslation(env.GEMINI_API_KEY, text, sourceHint, targetLanguage);
          await env.LEXIVAULT_KV.put(cacheKey, JSON.stringify(translation));
        }

        return jsonResponse({ translation });
      }

      if (url.pathname === '/api/bookmark' && request.method === 'POST') {
        const body = await request.json();
        const username = normalizeUser(body.username);
        const rawWord = String(body.word || '').trim();
        const normWord = normalizeWord(rawWord);
        const language = String(body.language || 'Unknown').trim();
        const bookmarked = Boolean(body.bookmarked);

        if (!username || !normWord) {
          return jsonResponse({ error: 'Username and word are required' }, 400);
        }

        const pin = request.headers.get('X-User-Pin') || body.pin || '';
        const userData = await getUserData(env.LEXIVAULT_KV, username);
        if (!(await verifyPin(userData, pin))) {
          return jsonResponse({ error: 'PIN required or incorrect for this username', pinRequired: true }, 401);
        }

        if (bookmarked) {
          const entry = {
            word: rawWord,
            key: normWord,
            language,
            timestamp: Date.now(),
          };
          userData.bookmarks = [
            entry,
            ...userData.bookmarks.filter((b) => normalizeWord(b.word) !== normWord),
          ];
        } else {
          userData.bookmarks = userData.bookmarks.filter(
            (b) => normalizeWord(b.word) !== normWord
          );
        }

        await saveUserData(env.LEXIVAULT_KV, username, userData);
        return jsonResponse({ bookmarks: userData.bookmarks });
      }

      if (url.pathname === '/api/import' && request.method === 'POST') {
        const body = await request.json();
        const username = normalizeUser(body.username);
        const incomingBookmarks = Array.isArray(body.bookmarks) ? body.bookmarks : [];
        const incomingHistory = Array.isArray(body.history) ? body.history : [];
        const incomingSrs = body.srs && typeof body.srs === 'object' ? body.srs : {};
        const incomingDefs = body.definitions && typeof body.definitions === 'object' ? body.definitions : {};

        if (!username) {
          return jsonResponse({ error: 'Username is required' }, 400);
        }

        const pin = request.headers.get('X-User-Pin') || body.pin || '';
        const userData = await getUserData(env.LEXIVAULT_KV, username);
        if (!(await verifyPin(userData, pin))) {
          return jsonResponse({ error: 'PIN required or incorrect for this username', pinRequired: true }, 401);
        }

        const seen = new Set(userData.bookmarks.map((b) => normalizeWord(b.word)));
        let addedCount = 0;
        incomingBookmarks.forEach((b) => {
          const w = String(b?.word || b || '').trim();
          const nw = normalizeWord(w);
          if (w && !seen.has(nw)) {
            seen.add(nw);
            userData.bookmarks.push({
              word: w,
              key: nw,
              language: String(b?.language || 'Imported').trim(),
              timestamp: Number(b?.timestamp) || Date.now(),
            });
            addedCount++;
          }
        });

        await saveUserData(env.LEXIVAULT_KV, username, userData);

        const defKeys = Object.keys(incomingDefs).slice(0, 50);
        await Promise.all(
          defKeys.map(async (k) => {
            const nw = normalizeWord(k);
            if (nw && incomingDefs[k] && incomingDefs[k].definition) {
              await env.LEXIVAULT_KV.put(`def:${nw}`, JSON.stringify(incomingDefs[k]));
            }
          })
        );

        return jsonResponse({ bookmarks: userData.bookmarks, addedCount });
      }

      if (url.pathname === '/api/delete' && request.method === 'POST') {
        const body = await request.json();
        const username = normalizeUser(body.username);
        const target = body.target === 'bookmarks' ? 'bookmarks' : 'history';
        const words = Array.isArray(body.words) ? body.words.map(normalizeWord) : [];

        if (!username || words.length === 0) {
          return jsonResponse({ error: 'Username and words array are required' }, 400);
        }

        const pin = request.headers.get('X-User-Pin') || body.pin || '';
        const wordSet = new Set(words);
        const userData = await getUserData(env.LEXIVAULT_KV, username);
        if (!(await verifyPin(userData, pin))) {
          return jsonResponse({ error: 'PIN required or incorrect for this username', pinRequired: true }, 401);
        }

        userData[target] = userData[target].filter(
          (item) => !wordSet.has(normalizeWord(item.word))
        );
        await saveUserData(env.LEXIVAULT_KV, username, userData);

        return jsonResponse({
          history: userData.history,
          bookmarks: userData.bookmarks,
        });
      }

      if (env.ASSETS) {
        return env.ASSETS.fetch(request);
      }
      return new Response('Not Found', { status: 404, headers: CORS_HEADERS });
    } catch (err) {
      return jsonResponse({ error: err.message || 'Internal Worker error' }, 500);
    }
  },
};
