const BASE = "https://api.intelligence.io.solutions/api/v1/chat/completions";

const KEY = import.meta.env.VITE_IO_KEY;
const MODEL = import.meta.env.VITE_IO_MODEL || "Qwen/Qwen3-Next-80B-A3B-Instruct";

if (!KEY) {
  // Подсказка в рантайме — чтобы не мучиться
  console.warn("VITE_IO_KEY не задан. Укажите его в .env.local");
}

/** Удаляет возможные ```json ... ``` обёртки и парсит JSON. */
export function safeParseJSON(maybeJSON) {
  if (typeof maybeJSON !== "string") return maybeJSON;
  const stripped = maybeJSON
    .replace(/^\s*```(?:json)?\s*/i, "")
    .replace(/\s*```\s*$/i, "");
  try {
    return JSON.parse(stripped);
  } catch {
    // Попытка выщипать JSON из текста
    const start = stripped.indexOf("{");
    const end = stripped.lastIndexOf("}");
    if (start !== -1 && end !== -1 && end > start) {
      const candidate = stripped.slice(start, end + 1);
      try { return JSON.parse(candidate); } catch {}
    }
    throw new Error("LLM вернул невалидный JSON. Содержимое: " + stripped);
  }
}

/**
 * Унифицированный JSON-вызов.
 * @param {object} p
 * @param {string} p.system - system prompt
 * @param {string} p.user - user prompt
 * @param {number} [p.temperature=0.2]
 * @param {boolean} [p.json=true] - форсировать JSON ответ
 */
export async function chatJSON({ system, user, temperature = 0.2, json = true }) {
  const body = {
    model: MODEL,
    response_format: json ? { type: "json_object" } : undefined,
    messages: [
      ...(system ? [{ role: "system", content: system }] : []),
      { role: "user", content: user }
    ],
    temperature
  };

  const res = await fetch(BASE, {
    method: "POST",
    headers: {
      "Authorization": `Bearer ${KEY}`,
      "Accept": "application/json",
      "Content-Type": "application/json; charset=utf-8"
    },
    body: JSON.stringify(body)
  });

  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(`API error ${res.status}: ${text || res.statusText}`);
  }

  const data = await res.json();
  const content = data?.choices?.[0]?.message?.content ?? "";
  return safeParseJSON(content);
}
