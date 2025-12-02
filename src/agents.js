import { chatJSON } from "./lib/ioClient";

/**
 * Agent 1: строит контекст по вводу пользователя.
 */
export async function buildContext({ description, tone, audience, count }) {
  const system = `Ты контент-стратег уровня senior. Отвечай ТОЛЬКО корректным JSON.
Поле "language" всегда "ru".`;

  const user = `
Сформируй рабочий CONTEXT по краткому описанию задачи.

Ввод:
- Описание: """${description.trim()}"""
- Тональность: ${tone || "деловой, вдохновляющий"}
- Аудитория: ${audience || "специалисты 25–35"}
- Количество постов: ${count}

Ограничения:
- Посты ориентированы на соцсети. Нужны короткие, ёмкие, полезные тексты.
- Для X (Twitter) версия должна умещаться в 280 символов; но основной текст можно до ~800 символов.
- Язык — русский. Без токсичности, кликбейта и дискриминации.
- Стиль — конкретика, 1 идея = 1 пост, минимум воды.

Верни JSON вида:
{
  "context": {
    "brief": "краткий пересказ цели",
    "audience": "…",
    "tone": "…",
    "language": "ru",
    "count": 5,
    "constraints": {
      "max_main_chars": 800,
      "max_x_chars": 280,
      "forbidden": ["оскорбления","кликбейт","ложь"],
      "style_notes": ["деловой","вдохновляющий","практичность","конкретные советы"]
    },
    "success_criteria": [
      "пост самодостаточен",
      "1 мысль — 1 пост",
      "ясная формулировка ценности",
      "без воды",
      "читабельность"
    ]
  }
}`;

  const { context } = await chatJSON({ system, user });
  return context;
}

/**
 * Agent 2: генерирует список актуальных тем (широкий нетто).
 */
export async function fetchHotTopics(dateISO) {
  const system = `Ты генерируешь только JSON без пояснений.`;
  const user = `Сформируй список из 30 актуальных тем на русском на дату ${dateISO}.
Верни {"topics":["тема 1","тема 2", "..."]}`;
  const { topics } = await chatJSON({ system, user });
  return topics;
}

/**
 * Agent 3: выбирает релевантные темы под контекст и количество N.
 */
export async function pickTopics(context, topics) {
  const system = `Верни JSON и только JSON.`;
  const user = `Дано:
CONTEXT=${JSON.stringify(context, null, 2)}
TOPICS=${JSON.stringify(topics)}

Выбери наиболее релевантные темы числом ${context.count}.
Верни JSON вида:
{"selected":[{"topic":"...","reason":"кратко почему подходит"}]}`;
  const { selected } = await chatJSON({ system, user, temperature: 0.1 });
  return selected;
}

/**
 * Agent 4: адаптирует темы под аудиторию/тон и делает мини-план поста.
 */
export async function tailorPlans(context, selected) {
  const system = `Отвечай валидным JSON.`;
  const user = `Преобразуй темы в конкретные планы постов под CONTEXT.
CONTEXT=${JSON.stringify(context)}
SELECTED=${JSON.stringify(selected)}

Верни:
{
  "plans":[
    {"topic":"...","angle":"ракурс/посыл",
     "key_points":["1","2","3"],
     "cta":"короткий call-to-action"}
  ]
}`;
  const { plans } = await chatJSON({ system, user });
  return plans;
}

/**
 * Agent 5: пишет черновик поста для каждого плана.
 */
export async function writePost(context, plan) {
  const system = `Ты строгий копирайтер для соцсетей. Верни JSON.`;
  const user = `Напиши 1 пост на русском по плану:
PLAN=${JSON.stringify(plan)}
Требования:
- Тон: ${context.tone}. Аудитория: ${context.audience}.
- До ${context.constraints.max_main_chars} символов.
- Внизу дай короткую версию "x_version" до ${context.constraints.max_x_chars} символов.
- Без хэштегов, без смайлов, без кликбейта, максимум пользы.

Формат:
{"post":"основной текст","x_version":"короткая версия для X"}`;
  const draft = await chatJSON({ system, user, temperature: 0.5 });
  return draft;
}

/**
 * Agent 6: валидирует пост на соответствие контексту и ограничениям.
 */
export async function validatePost(context, draft) {
  const system = `Ты линтер редактор. Верни JSON.`;
  const user = `Проверь пост на соответствие CONTEXT.
CONTEXT=${JSON.stringify(context)}
DRAFT=${JSON.stringify(draft)}

Проверь:
- язык ru
- соответствие тону/аудитории
- нет токсичности/кликбейта/ложи
- длина не превышает лимиты (main/x)

Верни:
{"ok":true|false,"issues":["если есть"]}`;
  const res = await chatJSON({ system, user, temperature: 0.0 });
  return res;
}

/**
 * Agent 7: исправляет пост если есть проблемы.
 */
export async function improvePost(context, draft, issues) {
  const system = `Ты редактор. Верни JSON.`;
  const user = `Если issues пуст, верни тот же текст. Иначе — исправь.
CONTEXT=${JSON.stringify(context)}
DRAFT=${JSON.stringify(draft)}
ISSUES=${JSON.stringify(issues)}
Формат:
{"final":"исправленный основной текст","x_version":"исправленная короткая"}`;
  const res = await chatJSON({ system, user, temperature: 0.2 });
  return res;
}
