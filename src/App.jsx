import React from "react";
import {
  buildContext,
  fetchHotTopics,
  pickTopics,
  tailorPlans,
  writePost,
  validatePost,
  improvePost
} from "./agents";
import PostCard from "./components/PostCard";

const todayISO = new Date().toISOString().slice(0, 10);

export default function App() {
  const [description, setDescription] = React.useState("Хочу идеи постов для X про IT и карьеру.");
  const [tone, setTone] = React.useState("деловой, вдохновляющий");
  const [audience, setAudience] = React.useState("специалисты 25–35");
  const [count, setCount] = React.useState(5);

  const [running, setRunning] = React.useState(false);
  const [log, setLog] = React.useState([]);
  const [result, setResult] = React.useState([]);

  const pushLog = (msg) =>
    setLog((l) => [...l, { t: new Date().toLocaleTimeString(), msg }]);

  const run = async () => {
    setRunning(true);
    setLog([]);
    setResult([]);

    try {
      // 1) CONTEXT
      pushLog("Шаг 1/7: строю контекст…");
      const context = await buildContext({ description, tone, audience, count });
      pushLog("Контекст готов.");

      // 2) HOT TOPICS
      pushLog("Шаг 2/7: запрашиваю актуальные темы…");
      const topics = await fetchHotTopics(todayISO);
      pushLog(`Получено тем: ${topics.length}.`);

      // 3) PICK
      pushLog("Шаг 3/7: отбираю темы под ваш бриф…");
      const selected = await pickTopics(context, topics);
      pushLog(`Выбрано: ${selected.length}.`);

      // 4) TAILOR plans
      pushLog("Шаг 4/7: готовлю планы постов…");
      const plans = await tailorPlans(context, selected);
      pushLog("Планы готовы.");

      // 5) WRITE drafts (parallel)
      pushLog("Шаг 5/7: пишу черновики…");
      const drafts = await Promise.all(plans.map(async (plan) => {
        const d = await writePost(context, plan);
        return { topic: plan.topic, ...d };
      }));
      pushLog("Черновики получены.");

      // 6) VALIDATE (parallel)
      pushLog("Шаг 6/7: проверяю соответствие…");
      const validations = await Promise.all(
        drafts.map((d) => validatePost(context, d))
      );

      // 7) IMPROVE (parallel)
      pushLog("Шаг 7/7: улучшаю там, где нужно…");
      const improved = await Promise.all(
        drafts.map((d, i) => improvePost(context, d, validations[i].issues ?? []))
      );

      const final = improved.map((imp, i) => ({
        topic: drafts[i].topic,
        text: imp.final || drafts[i].post,
        x_version: imp.x_version || drafts[i].x_version,
        ok: validations[i].ok ?? true,
        issues: validations[i].issues ?? []
      }));

      setResult(final);
      pushLog("Готово ✓");
    } catch (e) {
      console.error(e);
      pushLog("Ошибка: " + (e?.message || e));
    } finally {
      setRunning(false);
    }
  };

  return (
    <div className="container">
      <h1>Многошаговый генератор постов</h1>
      <div className="small">
        Агентный пайплайн: Контекст → Темы → Отбор → План → Черновик → Проверка → Улучшение
      </div>

      <h2>Вводные</h2>
      <div className="panel">
        <div className="row">
          <div>
            <label>Описание</label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Что именно вы хотите публиковать?"
            />
          </div>
          <div>
            <label>Тональность</label>
            <input
              value={tone}
              onChange={(e) => setTone(e.target.value)}
              placeholder="деловой, вдохновляющий…"
            />

            <div style={{ height: 12 }} />

            <label>Аудитория</label>
            <input
              value={audience}
              onChange={(e) => setAudience(e.target.value)}
              placeholder="специалисты 25–35…"
            />

            <div style={{ height: 12 }} />

            <label>Количество постов</label>
            <select value={count} onChange={(e) => setCount(Number(e.target.value))}>
              {Array.from({ length: 10 }).map((_, i) => (
                <option key={i + 1} value={i + 1}>{i + 1}</option>
              ))}
            </select>

            <div style={{ height: 12 }} />
            <button disabled={running} onClick={run}>
              {running ? "Генерация…" : "Сгенерировать"}
            </button>
          </div>
        </div>
        <div className="footer-note">
          Язык и платформа намеренно исключены из формы. По умолчанию язык — ru.
        </div>
      </div>

      <h2>Лог</h2>
      <div className="panel">
        {log.length === 0 ? (
          <div className="small">Здесь появятся шаги пайплайна…</div>
        ) : (
          <ul style={{margin:0, paddingLeft:18}}>
            {log.map((l, i) => (
              <li key={i} className="small">
                <span className="kbd">{l.t}</span> — {l.msg}
              </li>
            ))}
          </ul>
        )}
      </div>

      <h2>Результат</h2>
      <div className="panel">
        {result.length === 0 ? (
          <div className="small">Посты появятся здесь.</div>
        ) : (
          <div className="posts">
            {result.map((p, i) => (
              <PostCard key={i} post={p} index={i} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
