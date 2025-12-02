import React from "react";

export default function PostCard({ post, index }) {
  const [copied, setCopied] = React.useState(false);
  const [copiedX, setCopiedX] = React.useState(false);

  const copy = async (txt, which) => {
    try {
      await navigator.clipboard.writeText(txt);
      which === "x" ? setCopiedX(true) : setCopied(true);
      setTimeout(() => (which === "x" ? setCopiedX(false) : setCopied(false)), 1200);
    } catch {}
  };

  return (
    <div className="card">
      <div style={{display:"flex", gap:8, alignItems:"center", marginBottom:8}}>
        <div className="badge muted">#{index + 1}</div>
        {post.ok ? <div className="badge ok">ok</div> : <div className="badge err">fix</div>}
        <div className="small">Тема: <span className="kbd">{post.topic}</span></div>
      </div>

      <div style={{whiteSpace:"pre-wrap"}}>{post.text}</div>

      <hr className="sep" />

      <div className="small"><b>Версия для X:</b> {post.x_version}</div>

      {post.issues?.length ? (
        <>
          <hr className="sep" />
          <div className="small">
            <b>Issues:</b> {post.issues.join("; ")}
          </div>
        </>
      ) : null}

      <div style={{display:"flex", gap:8, marginTop:10}}>
        <button className="btn-secondary" onClick={() => copy(post.text, "main")}>
          {copied ? "Скопировано ✓" : "Копировать пост"}
        </button>
        <button className="btn-secondary" onClick={() => copy(post.x_version, "x")}>
          {copiedX ? "X-версия ✓" : "Копировать X-версию"}
        </button>
      </div>
    </div>
  );
}
