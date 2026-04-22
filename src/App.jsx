import { useState, useEffect, useRef, useCallback } from "react";
import { createClient } from "@supabase/supabase-js";

// ─── Supabase ─────────────────────────────────────────────────────────────────
const supabase = createClient(
  import.meta.env.VITE_SUPABASE_URL,
  import.meta.env.VITE_SUPABASE_ANON_KEY
);

// ─── Claude API ───────────────────────────────────────────────────────────────
const CLAUDE_MODEL = "claude-sonnet-4-20250514";
const API_HEADERS = {
  "Content-Type": "application/json",
  "anthropic-version": "2023-06-01",
  "anthropic-dangerous-direct-browser-access": "true",
  "x-api-key": import.meta.env.VITE_ANTHROPIC_KEY,
};

// ─── API: Identificar anime por imagen ───────────────────────────────────────
async function identifyAnimeFromImage(base64Image, mediaType) {
  try {
    const res = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: API_HEADERS,
      body: JSON.stringify({
        model: CLAUDE_MODEL,
        max_tokens: 1500,
        messages: [{
          role: "user",
          content: [
            { type: "image", source: { type: "base64", media_type: mediaType, data: base64Image } },
            { type: "text", text: `Identify the anime in this image. Search the web for accurate details. Respond ONLY with valid JSON, no markdown, no backticks, no extra text:
{"name":"english name","nameJP":"japanese name","year":2013,"genres":["Action","Drama"],"synopsis":"detailed synopsis in Spanish minimum 3 sentences","episodes":25,"seasons":1,"status":"Completed","studio":"studio name","rating":9.0,"confidence":90,"ovas":2,"movies":1,"airDate":"2013-04-07","endDate":"2013-09-28","streaming":["Crunchyroll","Netflix"]}` }
          ]
        }],
        tools: [{ type: "web_search_20250305", name: "web_search" }]
      })
    });
    const data = await res.json();
    if (data.error) return null;
    const text = data.content?.filter(b => b.type === "text").map(b => b.text).join("") || "";
    const match = text.match(/\{[\s\S]*\}/);
    if (!match) return null;
    return JSON.parse(match[0]);
  } catch { return null; }
}

// ─── API: Buscar anime por nombre ─────────────────────────────────────────────
async function searchAnimeByName(name) {
  try {
    const res = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: API_HEADERS,
      body: JSON.stringify({
        model: CLAUDE_MODEL,
        max_tokens: 1500,
        messages: [{
          role: "user",
          content: `Search the web for the anime "${name}" and give me accurate detailed info. Respond ONLY with valid JSON, no markdown, no backticks, no extra text:
{"name":"english name","nameJP":"japanese name","year":2013,"genres":["Action","Drama"],"synopsis":"detailed synopsis in Spanish minimum 3 sentences","episodes":25,"seasons":1,"status":"Completed","studio":"studio name","rating":9.0,"ovas":2,"movies":1,"airDate":"2013-04-07","endDate":"2013-09-28","streaming":["Crunchyroll","Netflix"]}`
        }],
        tools: [{ type: "web_search_20250305", name: "web_search" }]
      })
    });
    const data = await res.json();
    if (data.error) return null;
    const text = data.content?.filter(b => b.type === "text").map(b => b.text).join("") || "";
    const match = text.match(/\{[\s\S]*\}/);
    if (!match) return null;
    return JSON.parse(match[0]);
  } catch { return null; }
}

// ─── Constantes ───────────────────────────────────────────────────────────────
const GENEROS = ["Acción","Aventura","Comedia","Drama","Fantasía","Terror","Mecha","Misterio","Romance","Ciencia Ficción","Slice of Life","Deportes","Sobrenatural","Thriller","Isekai","Shonen","Shojo","Seinen","Josei","Psychological","Gore","Musical","Histórico","Militar","Magia","Escolar"];
const GENERO_EMOJIS = {"Acción":"⚔️","Aventura":"🗺️","Comedia":"😄","Drama":"🎭","Fantasía":"🧙","Terror":"👻","Mecha":"🤖","Misterio":"🔍","Romance":"💕","Ciencia Ficción":"🚀","Slice of Life":"🌸","Deportes":"⚽","Sobrenatural":"✨","Thriller":"😰","Isekai":"🌀","Shonen":"💪","Shojo":"🌺","Seinen":"🔥","Josei":"👩","Psychological":"🧠","Gore":"🩸","Musical":"🎵","Histórico":"🏯","Militar":"🎖️","Magia":"🪄","Escolar":"🏫"};
const ESTADO_COLOR = { Completed: "#16a34a", Ongoing: "#d97706", Unknown: "#9ca3af" };
const ESTADO_ES = { Completed: "Completado", Ongoing: "En emisión", Unknown: "Desconocido" };
const WATCH_LABELS = { unwatched: "Por ver", watching: "Viendo", completed: "Completado", dropped: "Abandonado" };
const WATCH_COLORS = { unwatched: "#94a3b8", watching: "#f59e0b", completed: "#22c55e", dropped: "#ef4444" };
const WATCH_BG = { unwatched: "#f8fafc", watching: "#fffbeb", completed: "#f0fdf4", dropped: "#fff1f2" };
const WATCH_ICONS = { unwatched: "🕐", watching: "▶️", completed: "✅", dropped: "🚫" };
const STREAMING_COLORS = {"Crunchyroll":"#f97316","Netflix":"#ef4444","Funimation":"#6366f1","Amazon Prime":"#06b6d4","Disney+":"#1d4ed8","HBO Max":"#7c3aed","Apple TV+":"#374151","Youtube":"#dc2626"};

// ─── Iconos SVG ───────────────────────────────────────────────────────────────
const Ico = ({ d, size = 20, color = "currentColor", fill = "none", sw = 2 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill={fill} stroke={color} strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round">
    {Array.isArray(d) ? d.map((p, i) => <path key={i} d={p} />) : <path d={d} />}
  </svg>
);
const Icons = {
  Home: () => <Ico d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z M9 22V12h6v10" />,
  List: () => <Ico d={["M8 6h13","M8 12h13","M8 18h13","M3 6h.01","M3 12h.01","M3 18h.01"]} />,
  Grid: () => <Ico d={["M3 3h7v7H3z","M14 3h7v7h-7z","M14 14h7v7h-7z","M3 14h7v7H3z"]} />,
  Stats: () => <Ico d={["M18 20V10","M12 20V4","M6 20v-6"]} />,
  BookmarkFill: () => <Ico d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z" fill="currentColor" />,
  Bookmark: () => <Ico d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z" />,
  Back: () => <Ico d="M15 18l-6-6 6-6" />,
  X: () => <Ico d={["M18 6L6 18","M6 6l12 12"]} />,
  Plus: () => <Ico d={["M12 5v14","M5 12h14"]} />,
  Trash: () => <Ico d={["M3 6h18","M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"]} />,
  Edit: () => <Ico d={["M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7","M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"]} />,
  Search: () => <Ico d={["M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14z","M21 21l-4.35-4.35"]} />,
  Star: () => <Ico d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" fill="#f59e0b" color="#f59e0b" />,
  History: () => <Ico d={["M12 8v4l3 3","M3.05 11a9 9 0 1 1 .5 4m-.5 5v-5h5"]} />,
  LogOut: () => <Ico d={["M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4","M16 17l5-5-5-5","M21 12H9"]} />,
  User: () => <Ico d={["M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2","M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8z"]} />,
  Eye: () => <Ico d={["M1 12s4-8 11-8 11 8 11 8","M1 12s4 8 11 8 11-8 11-8","M12 12m-3 0a3 3 0 1 0 6 0 3 3 0 0 0-6 0"]} />,
  EyeOff: () => <Ico d={["M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94","M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19","M1 1l22 22"]} />,
};

// ─── Pantalla Auth ────────────────────────────────────────────────────────────
function AuthScreen({ onAuth }) {
  const [modo, setModo] = useState("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [msg, setMsg] = useState(null);

  const handleSubmit = async () => {
    if (!email.trim() || !password.trim()) { setError("Completa todos los campos"); return; }
    setLoading(true); setError(null); setMsg(null);
    try {
      if (modo === "login") {
        const { data, error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        onAuth(data.user);
      } else if (modo === "register") {
        const { error } = await supabase.auth.signUp({ email, password });
        if (error) throw error;
        setMsg("✅ Cuenta creada. Revisa tu email para confirmar.");
        setModo("login");
      } else {
        const { error } = await supabase.auth.resetPasswordForEmail(email);
        if (error) throw error;
        setMsg("✅ Revisa tu email para recuperar tu contraseña.");
        setModo("login");
      }
    } catch (e) {
      const msgs = {
        "Invalid login credentials": "Email o contraseña incorrectos",
        "User already registered": "Este email ya está registrado",
        "Password should be at least 6 characters": "La contraseña debe tener al menos 6 caracteres",
      };
      setError(msgs[e.message] || e.message);
    } finally { setLoading(false); }
  };

  return (
    <div style={{ minHeight: "100dvh", background: "linear-gradient(135deg, #eef2ff 0%, #fce7f3 100%)", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: "20px" }}>
      <div style={{ width: "100%", maxWidth: 400 }}>
        {/* Logo */}
        <div style={{ textAlign: "center", marginBottom: 32 }}>
          <div style={{ width: 72, height: 72, background: "linear-gradient(135deg,#818cf8,#6366f1)", borderRadius: 22, display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 14px", boxShadow: "0 8px 24px rgba(99,102,241,0.4)" }}>
            <span style={{ fontSize: 36 }}>⛩️</span>
          </div>
          <h1 style={{ margin: 0, fontSize: 30, fontWeight: 900, color: "#0f172a", fontFamily: "'Outfit',sans-serif" }}>AnimeVault</h1>
          <p style={{ margin: "4px 0 0", fontSize: 13, color: "#6366f1", fontWeight: 700, letterSpacing: 2 }}>TU COLECCIÓN PERSONAL</p>
        </div>

        {/* Card */}
        <div style={{ background: "#fff", borderRadius: 24, padding: 28, boxShadow: "0 8px 32px rgba(0,0,0,0.1)", border: "1.5px solid #f1f5f9" }}>
          {/* Tabs */}
          {modo !== "recovery" && (
            <div style={{ display: "flex", gap: 2, background: "#f1f5f9", borderRadius: 14, padding: 4, marginBottom: 24 }}>
              {[["login","Iniciar sesión"],["register","Registrarse"]].map(([key, label]) => (
                <button key={key} onClick={() => { setModo(key); setError(null); setMsg(null); }} style={{ flex: 1, padding: "9px 0", border: "none", cursor: "pointer", borderRadius: 10, background: modo === key ? "#fff" : "transparent", color: modo === key ? "#6366f1" : "#94a3b8", fontWeight: 800, fontSize: 13, boxShadow: modo === key ? "0 1px 6px rgba(0,0,0,0.1)" : "none", transition: "all 0.2s", fontFamily: "'Nunito',sans-serif" }}>{label}</button>
              ))}
            </div>
          )}

          {modo === "recovery" && (
            <div style={{ marginBottom: 20 }}>
              <button onClick={() => { setModo("login"); setError(null); }} style={{ background: "none", border: "none", color: "#6366f1", cursor: "pointer", fontSize: 13, fontWeight: 700, display: "flex", alignItems: "center", gap: 6, padding: 0 }}><Icons.Back /> Volver</button>
              <h3 style={{ margin: "12px 0 4px", fontSize: 18, fontWeight: 800, color: "#0f172a", fontFamily: "'Outfit',sans-serif" }}>Recuperar contraseña</h3>
              <p style={{ margin: 0, fontSize: 12, color: "#94a3b8" }}>Te enviaremos un link a tu email</p>
            </div>
          )}

          {error && <div style={{ background: "#fff1f2", border: "1px solid #fecdd3", borderRadius: 12, padding: "10px 14px", marginBottom: 16, fontSize: 13, color: "#e11d48", fontWeight: 600 }}>⚠️ {error}</div>}
          {msg && <div style={{ background: "#f0fdf4", border: "1px solid #bbf7d0", borderRadius: 12, padding: "10px 14px", marginBottom: 16, fontSize: 13, color: "#16a34a", fontWeight: 600 }}>{msg}</div>}

          {/* Email */}
          <div style={{ marginBottom: 14 }}>
            <label style={{ fontSize: 11, color: "#64748b", fontWeight: 700, letterSpacing: 0.5, textTransform: "uppercase", display: "block", marginBottom: 6 }}>Email</label>
            <input type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="tu@email.com" style={{ width: "100%", background: "#f8fafc", border: "1.5px solid #e2e8f0", borderRadius: 12, padding: "12px 14px", color: "#0f172a", fontSize: 14, outline: "none", boxSizing: "border-box" }} />
          </div>

          {/* Password */}
          {modo !== "recovery" && (
            <div style={{ marginBottom: 20 }}>
              <label style={{ fontSize: 11, color: "#64748b", fontWeight: 700, letterSpacing: 0.5, textTransform: "uppercase", display: "block", marginBottom: 6 }}>Contraseña</label>
              <div style={{ position: "relative" }}>
                <input type={showPass ? "text" : "password"} value={password} onChange={e => setPassword(e.target.value)} onKeyDown={e => e.key === "Enter" && handleSubmit()} placeholder="••••••••" style={{ width: "100%", background: "#f8fafc", border: "1.5px solid #e2e8f0", borderRadius: 12, padding: "12px 44px 12px 14px", color: "#0f172a", fontSize: 14, outline: "none", boxSizing: "border-box" }} />
                <button onClick={() => setShowPass(!showPass)} style={{ position: "absolute", right: 12, top: "50%", transform: "translateY(-50%)", background: "none", border: "none", cursor: "pointer", color: "#94a3b8", display: "flex" }}>
                  {showPass ? <Icons.EyeOff /> : <Icons.Eye />}
                </button>
              </div>
              {modo === "login" && <button onClick={() => { setModo("recovery"); setError(null); }} style={{ background: "none", border: "none", color: "#6366f1", cursor: "pointer", fontSize: 12, fontWeight: 700, marginTop: 6, padding: 0 }}>¿Olvidaste tu contraseña?</button>}
            </div>
          )}

          <button onClick={handleSubmit} disabled={loading} style={{ width: "100%", background: loading ? "#c7d2fe" : "linear-gradient(135deg,#818cf8,#6366f1)", border: "none", color: "#fff", borderRadius: 14, padding: "14px 0", cursor: loading ? "not-allowed" : "pointer", fontSize: 15, fontWeight: 800, boxShadow: "0 4px 16px rgba(99,102,241,0.4)", transition: "all 0.2s", fontFamily: "'Outfit',sans-serif" }}>
            {loading ? "Cargando..." : modo === "login" ? "Entrar" : modo === "register" ? "Crear cuenta" : "Enviar link"}
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── Tarjeta Anime ────────────────────────────────────────────────────────────
function AnimeCard({ anime, onClick, compact = false }) {
  const [hover, setHover] = useState(false);
  const imgSrc = anime.image_base64 ? `data:${anime.image_media_type||"image/jpeg"};base64,${anime.image_base64}` : null;
  return (
    <div onClick={() => onClick(anime)} onMouseEnter={() => setHover(true)} onMouseLeave={() => setHover(false)} style={{ background: "#fff", borderRadius: compact ? 16 : 20, overflow: "hidden", cursor: "pointer", border: "1.5px solid #f1f5f9", boxShadow: hover ? "0 12px 32px rgba(99,102,241,0.14)" : "0 2px 10px rgba(0,0,0,0.06)", transform: hover ? "translateY(-4px) scale(1.01)" : "translateY(0) scale(1)", transition: "all 0.22s cubic-bezier(0.34,1.56,0.64,1)" }}>
      <div style={{ height: compact ? 140 : 175, position: "relative", overflow: "hidden", background: "linear-gradient(135deg,#e0e7ff,#fce7f3)", display: "flex", alignItems: "center", justifyContent: "center" }}>
        {imgSrc ? <img src={imgSrc} style={{ width: "100%", height: "100%", objectFit: "cover" }} alt={anime.name} /> : <span style={{ fontSize: compact ? 48 : 60 }}>⛩️</span>}
        <div style={{ position: "absolute", inset: 0, background: "linear-gradient(to top, rgba(0,0,0,0.35) 0%, transparent 50%)" }} />
        {anime.watch_status && anime.watch_status !== "unwatched" && (
          <div style={{ position: "absolute", top: 8, right: 8, background: WATCH_COLORS[anime.watch_status], borderRadius: 20, padding: "3px 9px", fontSize: 9, fontWeight: 800, color: "#fff", letterSpacing: 0.5, boxShadow: "0 2px 8px rgba(0,0,0,0.2)" }}>{WATCH_ICONS[anime.watch_status]} {WATCH_LABELS[anime.watch_status].toUpperCase()}</div>
        )}
        {anime.is_favorite && (
          <div style={{ position: "absolute", top: 8, left: 8, background: "rgba(255,255,255,0.95)", borderRadius: "50%", width: 26, height: 26, display: "flex", alignItems: "center", justifyContent: "center", boxShadow: "0 2px 8px rgba(0,0,0,0.15)" }}>⭐</div>
        )}
        {anime.rating && <div style={{ position: "absolute", bottom: 8, right: 8, background: "rgba(0,0,0,0.7)", borderRadius: 8, padding: "2px 7px", fontSize: 10, color: "#fbbf24", fontWeight: 800 }}>★ {anime.rating}</div>}
      </div>
      <div style={{ padding: compact ? "10px 12px 12px" : "14px 16px 16px" }}>
        <div style={{ fontSize: compact ? 12 : 14, fontWeight: 800, color: "#0f172a", fontFamily: "'Outfit',sans-serif", lineHeight: 1.3, marginBottom: 6, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{anime.name}</div>
        <div style={{ display: "flex", gap: 4, flexWrap: "wrap", marginBottom: 7 }}>
          {anime.genres?.slice(0, 2).map(g => <span key={g} style={{ fontSize: 9, background: "#eef2ff", color: "#6366f1", borderRadius: 6, padding: "2px 7px", fontWeight: 700, border: "1px solid #e0e7ff" }}>{g}</span>)}
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <span style={{ fontSize: 10, color: "#94a3b8", fontWeight: 600 }}>{anime.year || "?"} • {anime.episodes ? `${anime.episodes} ep` : "?"}</span>
          <span style={{ fontSize: 9, color: ESTADO_COLOR[anime.status] || "#94a3b8", fontWeight: 700 }}>● {ESTADO_ES[anime.status] || "?"}</span>
        </div>
      </div>
    </div>
  );
}

// ─── Modal Detalle ────────────────────────────────────────────────────────────
function AnimeModal({ anime, onClose, onUpdate, onDelete }) {
  const [ws, setWs] = useState(anime.watch_status || "unwatched");
  const [fav, setFav] = useState(!!anime.is_favorite);
  const [ep, setEp] = useState(anime.watched_episodes || 0);
  const [editando, setEditando] = useState(false);
  const [tabActivo, setTabActivo] = useState("info");
  const imgSrc = anime.image_base64 ? `data:${anime.image_media_type||"image/jpeg"};base64,${anime.image_base64}` : null;
  const progress = anime.episodes ? Math.round((ep / anime.episodes) * 100) : 0;

  const save = (updates) => onUpdate({ ...anime, ...updates });

  if (editando) return <EditModal anime={anime} onSave={(d) => { save(d); setEditando(false); }} onCancel={() => setEditando(false)} />;

  return (
    <div style={{ position: "fixed", inset: 0, background: "rgba(15,23,42,0.55)", zIndex: 200, display: "flex", alignItems: "flex-end", backdropFilter: "blur(8px)" }} onClick={e => e.target === e.currentTarget && onClose()}>
      <div style={{ width: "100%", maxHeight: "95dvh", background: "#f8fafc", borderRadius: "28px 28px 0 0", overflow: "auto", boxShadow: "0 -12px 50px rgba(0,0,0,0.2)", animation: "slideUp 0.35s cubic-bezier(0.34,1.56,0.64,1)" }}>
        {/* Hero */}
        <div style={{ height: 250, position: "relative", overflow: "hidden", background: "linear-gradient(135deg,#e0e7ff,#fce7f3)" }}>
          {imgSrc ? <img src={imgSrc} style={{ width: "100%", height: "100%", objectFit: "cover" }} alt={anime.name} /> : <div style={{ display: "flex", alignItems: "center", justifyContent: "center", height: "100%", fontSize: 100, opacity: 0.3 }}>⛩️</div>}
          <div style={{ position: "absolute", inset: 0, background: "linear-gradient(to top, #f8fafc 0%, rgba(248,250,252,0.1) 60%)" }} />
          <button onClick={onClose} style={{ position: "absolute", top: 16, right: 16, background: "rgba(255,255,255,0.92)", border: "none", borderRadius: "50%", width: 38, height: 38, display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", color: "#374151", boxShadow: "0 2px 10px rgba(0,0,0,0.15)" }}><Icons.X /></button>
          <button onClick={() => { const nf = !fav; setFav(nf); save({ is_favorite: nf }); }} style={{ position: "absolute", top: 16, left: 16, background: "rgba(255,255,255,0.92)", border: "none", borderRadius: "50%", width: 38, height: 38, display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", color: fav ? "#f59e0b" : "#94a3b8", boxShadow: "0 2px 10px rgba(0,0,0,0.15)" }}>
            {fav ? <Icons.BookmarkFill /> : <Icons.Bookmark />}
          </button>
          <button onClick={() => setEditando(true)} style={{ position: "absolute", bottom: 60, right: 16, background: "rgba(255,255,255,0.92)", border: "none", borderRadius: "50%", width: 38, height: 38, display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", color: "#6366f1", boxShadow: "0 2px 10px rgba(0,0,0,0.15)" }}><Icons.Edit /></button>
        </div>

        <div style={{ padding: "6px 20px 40px" }}>
          <h2 style={{ fontSize: 24, fontWeight: 900, color: "#0f172a", fontFamily: "'Outfit',sans-serif", margin: "0 0 3px", lineHeight: 1.2 }}>{anime.name}</h2>
          {anime.name_jp && <p style={{ fontSize: 13, color: "#94a3b8", margin: "0 0 6px", fontStyle: "italic" }}>{anime.name_jp}</p>}
          {anime.rating && <div style={{ display: "flex", alignItems: "center", gap: 4, margin: "0 0 12px" }}><Icons.Star /><span style={{ fontSize: 14, fontWeight: 800, color: "#f59e0b" }}>{anime.rating}</span><span style={{ fontSize: 12, color: "#94a3b8" }}>/10</span></div>}
          <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginBottom: 18 }}>
            {anime.genres?.map(g => <span key={g} style={{ fontSize: 11, background: "#eef2ff", color: "#6366f1", border: "1px solid #e0e7ff", borderRadius: 20, padding: "4px 12px", fontWeight: 700 }}>{GENERO_EMOJIS[g]||""} {g}</span>)}
          </div>

          {/* Tabs */}
          <div style={{ display: "flex", gap: 2, background: "#f1f5f9", borderRadius: 14, padding: 4, marginBottom: 18 }}>
            {[["info","📋 Info"],["extra","🎬 Extra"],["progreso","📊 Progreso"],["estado","🎯 Estado"]].map(([key, label]) => (
              <button key={key} onClick={() => setTabActivo(key)} style={{ flex: 1, padding: "7px 0", border: "none", cursor: "pointer", borderRadius: 10, background: tabActivo === key ? "#fff" : "transparent", color: tabActivo === key ? "#6366f1" : "#94a3b8", fontWeight: 800, fontSize: 10, boxShadow: tabActivo === key ? "0 1px 6px rgba(0,0,0,0.1)" : "none", transition: "all 0.2s" }}>{label}</button>
            ))}
          </div>

          {/* Tab Info */}
          {tabActivo === "info" && (
            <div style={{ animation: "fadeIn 0.2s ease" }}>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr 1fr", gap: 8, marginBottom: 16 }}>
                {[{ label: "Año", value: anime.year||"?" },{ label: "Episodios", value: anime.episodes||"?" },{ label: "Temporadas", value: anime.seasons||"?" },{ label: "Estado", value: ESTADO_ES[anime.status]||"?", color: ESTADO_COLOR[anime.status] }].map(s => (
                  <div key={s.label} style={{ background: "#fff", borderRadius: 14, padding: "12px 6px", textAlign: "center", border: "1.5px solid #f1f5f9" }}>
                    <div style={{ fontSize: 14, fontWeight: 800, color: s.color||"#0f172a", fontFamily: "'Outfit',sans-serif" }}>{s.value}</div>
                    <div style={{ fontSize: 9, color: "#94a3b8", marginTop: 2, fontWeight: 600 }}>{s.label}</div>
                  </div>
                ))}
              </div>
              {anime.studio && <p style={{ fontSize: 12, color: "#64748b", margin: "0 0 14px" }}>🎬 Estudio: <span style={{ color: "#6366f1", fontWeight: 700 }}>{anime.studio}</span></p>}
              {anime.air_date && <p style={{ fontSize: 12, color: "#64748b", margin: "0 0 6px" }}>📅 Emisión: <span style={{ color: "#0f172a", fontWeight: 700 }}>{anime.air_date}{anime.end_date ? ` → ${anime.end_date}` : " → En curso"}</span></p>}
              <div style={{ background: "#fff", borderRadius: 16, padding: 16, border: "1.5px solid #f1f5f9", marginTop: 12 }}>
                <p style={{ fontSize: 13, color: "#374151", lineHeight: 1.75, margin: 0 }}>{anime.synopsis || "Sin sinopsis disponible."}</p>
              </div>
            </div>
          )}

          {/* Tab Extra */}
          {tabActivo === "extra" && (
            <div style={{ animation: "fadeIn 0.2s ease" }}>
              {/* OVAs y Películas */}
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginBottom: 18 }}>
                <div style={{ background: "#fff", borderRadius: 16, padding: 16, border: "1.5px solid #f1f5f9", textAlign: "center" }}>
                  <div style={{ fontSize: 28, marginBottom: 6 }}>📼</div>
                  <div style={{ fontSize: 22, fontWeight: 900, color: "#6366f1", fontFamily: "'Outfit',sans-serif" }}>{anime.ovas || 0}</div>
                  <div style={{ fontSize: 11, color: "#94a3b8", fontWeight: 700 }}>OVAs</div>
                </div>
                <div style={{ background: "#fff", borderRadius: 16, padding: 16, border: "1.5px solid #f1f5f9", textAlign: "center" }}>
                  <div style={{ fontSize: 28, marginBottom: 6 }}>🎬</div>
                  <div style={{ fontSize: 22, fontWeight: 900, color: "#6366f1", fontFamily: "'Outfit',sans-serif" }}>{anime.movies || 0}</div>
                  <div style={{ fontSize: 11, color: "#94a3b8", fontWeight: 700 }}>Películas</div>
                </div>
              </div>

              {/* Fechas */}
              {(anime.air_date || anime.end_date) && (
                <div style={{ background: "#fff", borderRadius: 16, padding: 16, border: "1.5px solid #f1f5f9", marginBottom: 16 }}>
                  <p style={{ fontSize: 11, color: "#94a3b8", margin: "0 0 12px", letterSpacing: 1, textTransform: "uppercase", fontWeight: 700 }}>📅 Fechas de emisión</p>
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                    {anime.air_date && <div style={{ background: "#f0fdf4", borderRadius: 12, padding: "10px 14px" }}>
                      <div style={{ fontSize: 10, color: "#16a34a", fontWeight: 700, marginBottom: 3 }}>INICIO</div>
                      <div style={{ fontSize: 13, fontWeight: 800, color: "#0f172a" }}>{anime.air_date}</div>
                    </div>}
                    {anime.end_date && <div style={{ background: "#fff1f2", borderRadius: 12, padding: "10px 14px" }}>
                      <div style={{ fontSize: 10, color: "#ef4444", fontWeight: 700, marginBottom: 3 }}>FIN</div>
                      <div style={{ fontSize: 13, fontWeight: 800, color: "#0f172a" }}>{anime.end_date}</div>
                    </div>}
                  </div>
                </div>
              )}

              {/* Streaming */}
              {anime.streaming?.length > 0 && (
                <div style={{ background: "#fff", borderRadius: 16, padding: 16, border: "1.5px solid #f1f5f9" }}>
                  <p style={{ fontSize: 11, color: "#94a3b8", margin: "0 0 12px", letterSpacing: 1, textTransform: "uppercase", fontWeight: 700 }}>📺 Dónde verlo</p>
                  <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                    {anime.streaming.map(s => (
                      <span key={s} style={{ background: (STREAMING_COLORS[s]||"#6366f1") + "15", color: STREAMING_COLORS[s]||"#6366f1", border: `1.5px solid ${STREAMING_COLORS[s]||"#6366f1"}40`, borderRadius: 20, padding: "6px 14px", fontSize: 12, fontWeight: 800 }}>▶ {s}</span>
                    ))}
                  </div>
                </div>
              )}

              {!anime.ovas && !anime.movies && !anime.air_date && !anime.streaming?.length && (
                <div style={{ textAlign: "center", padding: 40, color: "#94a3b8" }}>
                  <div style={{ fontSize: 48, marginBottom: 12 }}>🎬</div>
                  <p>No hay información extra.<br />Toca ✏️ para agregarla manualmente.</p>
                </div>
              )}
            </div>
          )}

          {/* Tab Progreso */}
          {tabActivo === "progreso" && (
            <div style={{ animation: "fadeIn 0.2s ease" }}>
              {anime.episodes ? (
                <>
                  <div style={{ display: "flex", flexDirection: "column", alignItems: "center", marginBottom: 24, padding: 20 }}>
                    <div style={{ position: "relative", width: 120, height: 120, marginBottom: 14 }}>
                      <svg width="120" height="120" style={{ transform: "rotate(-90deg)" }}>
                        <circle cx="60" cy="60" r="50" fill="none" stroke="#f1f5f9" strokeWidth="12" />
                        <circle cx="60" cy="60" r="50" fill="none" stroke="#6366f1" strokeWidth="12" strokeDasharray={`${2 * Math.PI * 50}`} strokeDashoffset={`${2 * Math.PI * 50 * (1 - progress / 100)}`} strokeLinecap="round" style={{ transition: "stroke-dashoffset 0.5s ease" }} />
                      </svg>
                      <div style={{ position: "absolute", inset: 0, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center" }}>
                        <span style={{ fontSize: 24, fontWeight: 900, color: "#0f172a", fontFamily: "'Outfit',sans-serif" }}>{progress}%</span>
                        <span style={{ fontSize: 10, color: "#94a3b8", fontWeight: 600 }}>completado</span>
                      </div>
                    </div>
                    <p style={{ fontSize: 15, fontWeight: 700, color: "#0f172a", margin: 0 }}>{ep} de {anime.episodes} episodios</p>
                  </div>
                  <div style={{ background: "#fff", borderRadius: 16, padding: 16, border: "1.5px solid #f1f5f9", marginBottom: 16 }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                      <button onClick={() => { const n = Math.max(0, ep-1); setEp(n); save({ watched_episodes: n }); }} style={{ background: "#f1f5f9", border: "none", borderRadius: 12, width: 44, height: 44, cursor: "pointer", color: "#374151", fontSize: 22, fontWeight: 700, display: "flex", alignItems: "center", justifyContent: "center" }}>−</button>
                      <div style={{ flex: 1, background: "#f1f5f9", borderRadius: 12, height: 44, position: "relative", overflow: "hidden" }}>
                        <div style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: `${progress}%`, background: "linear-gradient(90deg,#818cf8,#6366f1)", transition: "width 0.4s ease", borderRadius: 12 }} />
                        <span style={{ position: "relative", lineHeight: "44px", paddingLeft: 16, fontSize: 14, fontWeight: 800, color: "#0f172a" }}>{ep} / {anime.episodes}</span>
                      </div>
                      <button onClick={() => { const n = Math.min(anime.episodes, ep+1); setEp(n); save({ watched_episodes: n }); }} style={{ background: "#eef2ff", border: "none", borderRadius: 12, width: 44, height: 44, cursor: "pointer", color: "#6366f1", fontSize: 22, fontWeight: 700, display: "flex", alignItems: "center", justifyContent: "center" }}>+</button>
                    </div>
                  </div>
                  <div style={{ display: "flex", gap: 8 }}>
                    {[0, Math.floor(anime.episodes*0.25), Math.floor(anime.episodes*0.5), Math.floor(anime.episodes*0.75), anime.episodes].map((v, i) => (
                      <button key={i} onClick={() => { setEp(v); save({ watched_episodes: v }); }} style={{ flex: 1, padding: "8px 0", background: ep === v ? "#6366f1" : "#f1f5f9", color: ep === v ? "#fff" : "#64748b", border: "none", borderRadius: 10, cursor: "pointer", fontSize: 10, fontWeight: 700, transition: "all 0.2s" }}>
                        {i === 0 ? "0%" : i === 4 ? "100%" : `${i*25}%`}
                      </button>
                    ))}
                  </div>
                </>
              ) : (
                <div style={{ textAlign: "center", padding: 40, color: "#94a3b8" }}><div style={{ fontSize: 48, marginBottom: 12 }}>📊</div><p>Sin episodios registrados</p></div>
              )}
            </div>
          )}

          {/* Tab Estado */}
          {tabActivo === "estado" && (
            <div style={{ animation: "fadeIn 0.2s ease" }}>
              <p style={{ fontSize: 11, color: "#94a3b8", margin: "0 0 12px", letterSpacing: 1, textTransform: "uppercase", fontWeight: 700 }}>Estado de visualización</p>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, marginBottom: 20 }}>
                {Object.entries(WATCH_LABELS).map(([key, label]) => (
                  <button key={key} onClick={() => { setWs(key); save({ watch_status: key }); }} style={{ background: ws === key ? WATCH_BG[key] : "#fff", color: ws === key ? WATCH_COLORS[key] : "#94a3b8", border: `2px solid ${ws === key ? WATCH_COLORS[key] : "#e2e8f0"}`, borderRadius: 14, padding: "14px 12px", cursor: "pointer", fontSize: 13, fontWeight: 800, transition: "all 0.2s", display: "flex", alignItems: "center", gap: 8 }}>
                    <span style={{ fontSize: 18 }}>{WATCH_ICONS[key]}</span><span>{label}</span>{ws === key && <span style={{ marginLeft: "auto" }}>✓</span>}
                  </button>
                ))}
              </div>
              <div style={{ marginBottom: 20 }}>
                <p style={{ fontSize: 11, color: "#94a3b8", margin: "0 0 8px", letterSpacing: 1, textTransform: "uppercase", fontWeight: 700 }}>📝 Mis notas</p>
                <textarea value={anime.notes||""} onChange={e => save({ notes: e.target.value })} placeholder="Escribe tus comentarios..." style={{ width: "100%", background: "#fff", border: "1.5px solid #e2e8f0", borderRadius: 14, padding: "12px 14px", color: "#0f172a", fontSize: 13, outline: "none", resize: "none", height: 100, fontFamily: "'Nunito',sans-serif", lineHeight: 1.6, boxSizing: "border-box" }} />
              </div>
              <button onClick={() => { if (window.confirm("¿Eliminar este anime?")) { onDelete(anime.id); onClose(); } }} style={{ width: "100%", background: "#fff5f5", border: "1.5px solid #fecaca", color: "#ef4444", borderRadius: 14, padding: 14, cursor: "pointer", fontSize: 13, fontWeight: 800, display: "flex", alignItems: "center", justifyContent: "center", gap: 8 }}>
                <Icons.Trash /><span>Eliminar de mi lista</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// ─── Modal Edición ────────────────────────────────────────────────────────────
function EditModal({ anime, onSave, onCancel }) {
  const [data, setData] = useState({
    name: anime.name||"", name_jp: anime.name_jp||"", year: anime.year||"",
    episodes: anime.episodes||"", seasons: anime.seasons||"", studio: anime.studio||"",
    rating: anime.rating||"", synopsis: anime.synopsis||"", status: anime.status||"Unknown",
    genres: anime.genres||[], image_base64: anime.image_base64||null,
    image_media_type: anime.image_media_type||"image/jpeg",
    ovas: anime.ovas||0, movies: anime.movies||0,
    air_date: anime.air_date||"", end_date: anime.end_date||"",
    streaming: anime.streaming||[], notes: anime.notes||""
  });
  const fileRef = useRef();

  const toggleGenre = (g) => setData(prev => ({ ...prev, genres: prev.genres.includes(g) ? prev.genres.filter(x => x !== g) : [...prev.genres, g] }));
  const toggleStreaming = (s) => setData(prev => ({ ...prev, streaming: prev.streaming.includes(s) ? prev.streaming.filter(x => x !== s) : [...prev.streaming, s] }));
  const handleImg = (file) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (e) => { const b64 = e.target.result.split(",")[1]; setData(prev => ({ ...prev, image_base64: b64, image_media_type: file.type||"image/jpeg" })); };
    reader.readAsDataURL(file);
  };

  const streamingOptions = ["Crunchyroll","Netflix","Funimation","Amazon Prime","Disney+","HBO Max","Apple TV+","Youtube"];

  return (
    <div style={{ position: "fixed", inset: 0, background: "#f8fafc", zIndex: 300, display: "flex", flexDirection: "column", animation: "fadeIn 0.2s ease" }}>
      <div style={{ padding: "16px 20px 14px", display: "flex", alignItems: "center", gap: 12, background: "#fff", borderBottom: "1px solid #f1f5f9", boxShadow: "0 1px 6px rgba(0,0,0,0.05)" }}>
        <button onClick={onCancel} style={{ background: "#f1f5f9", border: "none", borderRadius: 12, width: 38, height: 38, display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", color: "#374151" }}><Icons.Back /></button>
        <h2 style={{ margin: 0, fontSize: 18, fontWeight: 800, color: "#0f172a", fontFamily: "'Outfit',sans-serif" }}>✏️ Editar anime</h2>
        <button onClick={() => { if (!data.name?.trim()) return; onSave({ ...anime, ...data }); }} style={{ marginLeft: "auto", background: "linear-gradient(135deg,#818cf8,#6366f1)", border: "none", borderRadius: 12, padding: "9px 18px", color: "#fff", fontWeight: 800, fontSize: 13, cursor: "pointer" }}>Guardar</button>
      </div>
      <div style={{ flex: 1, overflowY: "auto", padding: 20 }}>
        {/* Imagen */}
        <div onClick={() => fileRef.current?.click()} style={{ border: "2px dashed #c7d2fe", borderRadius: 18, padding: "24px 20px", textAlign: "center", cursor: "pointer", marginBottom: 20, background: "#fff" }}>
          {data.image_base64 ? <img src={`data:${data.image_media_type};base64,${data.image_base64}`} style={{ maxHeight: 150, borderRadius: 12, maxWidth: "100%" }} alt="preview" /> : <><div style={{ fontSize: 44, marginBottom: 8 }}>🖼️</div><p style={{ color: "#6366f1", fontWeight: 800, margin: "0 0 4px", fontSize: 14 }}>Cambiar imagen</p></>}
        </div>
        <input ref={fileRef} type="file" accept="image/*" style={{ display: "none" }} onChange={e => handleImg(e.target.files[0])} />

        {/* Campos básicos */}
        {[{ key: "name", label: "Nombre *", placeholder: "Attack on Titan" },{ key: "name_jp", label: "Nombre Japonés", placeholder: "Shingeki no Kyojin" },{ key: "studio", label: "Estudio", placeholder: "Wit Studio" }].map(f => (
          <div key={f.key} style={{ marginBottom: 14 }}>
            <label style={{ fontSize: 11, color: "#64748b", fontWeight: 700, letterSpacing: 0.5, textTransform: "uppercase", display: "block", marginBottom: 6 }}>{f.label}</label>
            <input value={data[f.key]} onChange={e => setData(prev => ({ ...prev, [f.key]: e.target.value }))} placeholder={f.placeholder} style={{ width: "100%", background: "#fff", border: "1.5px solid #e2e8f0", borderRadius: 12, padding: "11px 14px", color: "#0f172a", fontSize: 14, outline: "none", boxSizing: "border-box" }} />
          </div>
        ))}

        {/* Números */}
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginBottom: 14 }}>
          {[{ key: "year", label: "Año" },{ key: "episodes", label: "Episodios" },{ key: "seasons", label: "Temporadas" },{ key: "rating", label: "Rating (0-10)" },{ key: "ovas", label: "OVAs" },{ key: "movies", label: "Películas" }].map(f => (
            <div key={f.key}>
              <label style={{ fontSize: 11, color: "#64748b", fontWeight: 700, letterSpacing: 0.5, textTransform: "uppercase", display: "block", marginBottom: 6 }}>{f.label}</label>
              <input type="number" value={data[f.key]} onChange={e => setData(prev => ({ ...prev, [f.key]: Number(e.target.value)||0 }))} style={{ width: "100%", background: "#fff", border: "1.5px solid #e2e8f0", borderRadius: 12, padding: "11px 14px", color: "#0f172a", fontSize: 14, outline: "none", boxSizing: "border-box" }} />
            </div>
          ))}
        </div>

        {/* Fechas */}
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginBottom: 14 }}>
          {[{ key: "air_date", label: "Fecha inicio (YYYY-MM-DD)" },{ key: "end_date", label: "Fecha fin (YYYY-MM-DD)" }].map(f => (
            <div key={f.key}>
              <label style={{ fontSize: 11, color: "#64748b", fontWeight: 700, letterSpacing: 0.5, textTransform: "uppercase", display: "block", marginBottom: 6 }}>{f.label}</label>
              <input value={data[f.key]} onChange={e => setData(prev => ({ ...prev, [f.key]: e.target.value }))} placeholder="2013-04-07" style={{ width: "100%", background: "#fff", border: "1.5px solid #e2e8f0", borderRadius: 12, padding: "11px 14px", color: "#0f172a", fontSize: 13, outline: "none", boxSizing: "border-box" }} />
            </div>
          ))}
        </div>

        {/* Estado emisión */}
        <div style={{ marginBottom: 14 }}>
          <label style={{ fontSize: 11, color: "#64748b", fontWeight: 700, letterSpacing: 0.5, textTransform: "uppercase", display: "block", marginBottom: 6 }}>Estado de emisión</label>
          <div style={{ display: "flex", gap: 8 }}>
            {Object.entries(ESTADO_ES).map(([key, label]) => (
              <button key={key} onClick={() => setData(prev => ({ ...prev, status: key }))} style={{ flex: 1, padding: "9px 6px", border: `2px solid ${data.status === key ? ESTADO_COLOR[key] : "#e2e8f0"}`, background: data.status === key ? ESTADO_COLOR[key]+"15" : "#fff", color: data.status === key ? ESTADO_COLOR[key] : "#94a3b8", borderRadius: 12, cursor: "pointer", fontSize: 11, fontWeight: 700, transition: "all 0.2s" }}>{label}</button>
            ))}
          </div>
        </div>

        {/* Sinopsis */}
        <div style={{ marginBottom: 14 }}>
          <label style={{ fontSize: 11, color: "#64748b", fontWeight: 700, letterSpacing: 0.5, textTransform: "uppercase", display: "block", marginBottom: 6 }}>Sinopsis</label>
          <textarea value={data.synopsis} onChange={e => setData(prev => ({ ...prev, synopsis: e.target.value }))} placeholder="Describe el anime..." style={{ width: "100%", background: "#fff", border: "1.5px solid #e2e8f0", borderRadius: 12, padding: "12px 14px", color: "#0f172a", fontSize: 13, outline: "none", resize: "none", height: 110, fontFamily: "'Nunito',sans-serif", lineHeight: 1.6, boxSizing: "border-box" }} />
        </div>

        {/* Streaming */}
        <div style={{ marginBottom: 14 }}>
          <label style={{ fontSize: 11, color: "#64748b", fontWeight: 700, letterSpacing: 0.5, textTransform: "uppercase", display: "block", marginBottom: 8 }}>📺 Dónde verlo</label>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 7 }}>
            {streamingOptions.map(s => (
              <button key={s} onClick={() => toggleStreaming(s)} style={{ padding: "6px 12px", border: `1.5px solid ${data.streaming.includes(s) ? STREAMING_COLORS[s]||"#6366f1" : "#e2e8f0"}`, background: data.streaming.includes(s) ? (STREAMING_COLORS[s]||"#6366f1")+"15" : "#fff", color: data.streaming.includes(s) ? STREAMING_COLORS[s]||"#6366f1" : "#94a3b8", borderRadius: 20, cursor: "pointer", fontSize: 11, fontWeight: 700, transition: "all 0.2s" }}>{s}</button>
            ))}
          </div>
        </div>

        {/* Géneros */}
        <div>
          <label style={{ fontSize: 11, color: "#64748b", fontWeight: 700, letterSpacing: 0.5, textTransform: "uppercase", display: "block", marginBottom: 8 }}>Géneros</label>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 7 }}>
            {GENEROS.map(g => (
              <button key={g} onClick={() => toggleGenre(g)} style={{ padding: "6px 12px", border: `1.5px solid ${data.genres.includes(g) ? "#6366f1" : "#e2e8f0"}`, background: data.genres.includes(g) ? "#eef2ff" : "#fff", color: data.genres.includes(g) ? "#6366f1" : "#94a3b8", borderRadius: 20, cursor: "pointer", fontSize: 11, fontWeight: 700, transition: "all 0.2s" }}>{GENERO_EMOJIS[g]||""} {g}</button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── Pantalla Agregar ─────────────────────────────────────────────────────────
function AddScreen({ onAdd, onClose, userId }) {
  const [fase, setFase] = useState("inicio");
  const [preview, setPreview] = useState(null);
  const [resultado, setResultado] = useState(null);
  const [error, setError] = useState(null);
  const [busqueda, setBusqueda] = useState("");
  const [loadingMsg, setLoadingMsg] = useState("Analizando con IA...");
  const fileRef = useRef();
  const msgs = ["🔍 Buscando en la web...","🤖 Identificando anime...","📚 Obteniendo datos...","✨ Casi listo..."];
  let msgIdx = 0;

  const saveHistory = async (query, resultName) => {
    if (!userId) return;
    await supabase.from("search_history").insert({ user_id: userId, query, result_name: resultName });
  };

  const procesarArchivo = (file) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async (e) => {
      const dataUrl = e.target.result;
      setPreview(dataUrl);
      const base64 = dataUrl.split(",")[1];
      setFase("cargando"); setError(null);
      const interval = setInterval(() => { msgIdx = (msgIdx+1) % msgs.length; setLoadingMsg(msgs[msgIdx]); }, 2000);
      try {
        const info = await identifyAnimeFromImage(base64, file.type||"image/jpeg");
        clearInterval(interval);
        if (info?.name) {
          await saveHistory(`[imagen] ${info.name}`, info.name);
          setResultado({ ...info, image_base64: base64, image_media_type: file.type||"image/jpeg" });
          setFase("resultado");
        } else {
          setError("No se pudo identificar. Busca por nombre o ingresa manualmente.");
          setFase("inicio");
        }
      } catch { clearInterval(interval); setError("Error de conexión."); setFase("inicio"); }
    };
    reader.readAsDataURL(file);
  };

  const buscarManual = async () => {
    if (!busqueda.trim()) return;
    setFase("cargando"); setError(null);
    const interval = setInterval(() => { msgIdx = (msgIdx+1) % msgs.length; setLoadingMsg(msgs[msgIdx]); }, 2000);
    try {
      const info = await searchAnimeByName(busqueda.trim());
      clearInterval(interval);
      if (info?.name) {
        await saveHistory(busqueda.trim(), info.name);
        setResultado(info); setFase("resultado");
      } else { setError("Anime no encontrado. Intenta con otro nombre."); setFase("inicio"); }
    } catch { clearInterval(interval); setError("Error de búsqueda."); setFase("inicio"); }
  };

  const confirmar = () => {
    onAdd({ ...resultado, user_id: userId, watch_status: "unwatched", is_favorite: false, watched_episodes: 0, added_at: new Date().toISOString() });
    onClose();
  };

  if (fase === "manual") return <EditModal anime={resultado||{}} onSave={(d) => { if (!d.name?.trim()) return; onAdd({ ...d, user_id: userId, watch_status: "unwatched", is_favorite: false, watched_episodes: 0, added_at: new Date().toISOString() }); onClose(); }} onCancel={() => setFase("inicio")} />;

  return (
    <div style={{ position: "fixed", inset: 0, background: "#f8fafc", zIndex: 150, display: "flex", flexDirection: "column" }}>
      <div style={{ padding: "16px 20px 14px", display: "flex", alignItems: "center", gap: 12, background: "#fff", borderBottom: "1px solid #f1f5f9", boxShadow: "0 1px 6px rgba(0,0,0,0.05)" }}>
        <button onClick={onClose} style={{ background: "#f1f5f9", border: "none", borderRadius: 12, width: 38, height: 38, display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", color: "#374151" }}><Icons.Back /></button>
        <h2 style={{ margin: 0, fontSize: 18, fontWeight: 800, color: "#0f172a", fontFamily: "'Outfit',sans-serif" }}>➕ Agregar anime</h2>
      </div>
      <div style={{ flex: 1, overflowY: "auto", padding: 20 }}>
        {fase === "cargando" && (
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", height: 340, gap: 20 }}>
            <div style={{ width: 70, height: 70, position: "relative" }}>
              <div style={{ position: "absolute", inset: 0, border: "4px solid #eef2ff", borderRadius: "50%" }} />
              <div style={{ position: "absolute", inset: 0, border: "4px solid transparent", borderTop: "4px solid #6366f1", borderRadius: "50%", animation: "spin 1s linear infinite" }} />
              <div style={{ position: "absolute", inset: "12px", border: "3px solid transparent", borderTop: "3px solid #818cf8", borderRadius: "50%", animation: "spin 0.7s linear infinite reverse" }} />
            </div>
            <p style={{ color: "#6366f1", textAlign: "center", fontWeight: 700, fontSize: 15, fontFamily: "'Outfit',sans-serif" }}>{loadingMsg}</p>
          </div>
        )}
        {fase === "inicio" && (
          <>
            <div onClick={() => fileRef.current?.click()} style={{ border: "2px dashed #c7d2fe", borderRadius: 20, padding: "36px 20px", textAlign: "center", cursor: "pointer", marginBottom: 20, background: "#fff", transition: "all 0.2s" }} onMouseEnter={e => { e.currentTarget.style.borderColor="#6366f1"; e.currentTarget.style.background="#f5f3ff"; }} onMouseLeave={e => { e.currentTarget.style.borderColor="#c7d2fe"; e.currentTarget.style.background="#fff"; }}>
              {preview ? <img src={preview} style={{ maxHeight: 160, borderRadius: 12, maxWidth: "100%" }} alt="preview" /> : <><div style={{ fontSize: 52, marginBottom: 12 }}>📷</div><p style={{ color: "#6366f1", fontWeight: 800, fontFamily: "'Outfit',sans-serif", margin: "0 0 6px", fontSize: 16 }}>Subir imagen del anime</p><p style={{ color: "#94a3b8", fontSize: 12, margin: 0 }}>La IA identificará el anime automáticamente</p></>}
            </div>
            <input ref={fileRef} type="file" accept="image/*" style={{ display: "none" }} onChange={e => procesarArchivo(e.target.files[0])} />
            {error && <div style={{ background: "#fff1f2", border: "1px solid #fecdd3", borderRadius: 12, padding: "12px 16px", marginBottom: 16, fontSize: 12, color: "#e11d48", fontWeight: 600 }}>⚠️ {error}</div>}
            <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 20 }}>
              <div style={{ flex: 1, height: 1, background: "#e2e8f0" }} /><span style={{ color: "#94a3b8", fontSize: 11, fontWeight: 700, letterSpacing: 1 }}>O BUSCAR POR NOMBRE</span><div style={{ flex: 1, height: 1, background: "#e2e8f0" }} />
            </div>
            <div style={{ display: "flex", gap: 8, marginBottom: 16 }}>
              <input value={busqueda} onChange={e => setBusqueda(e.target.value)} onKeyDown={e => e.key === "Enter" && buscarManual()} placeholder="Ej: Demon Slayer, Naruto..." style={{ flex: 1, background: "#fff", border: "1.5px solid #e2e8f0", borderRadius: 14, padding: "12px 16px", color: "#0f172a", fontSize: 14, outline: "none", boxSizing: "border-box" }} />
              <button onClick={buscarManual} style={{ background: "linear-gradient(135deg,#818cf8,#6366f1)", border: "none", borderRadius: 14, padding: "0 20px", cursor: "pointer", color: "#fff", fontWeight: 800, fontSize: 13, boxShadow: "0 4px 12px rgba(99,102,241,0.4)" }}><Icons.Search /></button>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 16 }}>
              <div style={{ flex: 1, height: 1, background: "#e2e8f0" }} /><span style={{ color: "#94a3b8", fontSize: 11, fontWeight: 700, letterSpacing: 1 }}>O INGRESAR MANUALMENTE</span><div style={{ flex: 1, height: 1, background: "#e2e8f0" }} />
            </div>
            <button onClick={() => { setResultado({}); setFase("manual"); }} style={{ width: "100%", background: "#fff", border: "2px dashed #c7d2fe", color: "#6366f1", borderRadius: 14, padding: "14px 0", cursor: "pointer", fontSize: 14, fontWeight: 800, fontFamily: "'Outfit',sans-serif", display: "flex", alignItems: "center", justifyContent: "center", gap: 8 }}>
              <Icons.Edit /> Agregar datos manualmente
            </button>
          </>
        )}
        {fase === "resultado" && resultado && (
          <div style={{ animation: "slideUp 0.3s ease" }}>
            {resultado.confidence && (
              <div style={{ background: resultado.confidence > 70 ? "#f0fdf4" : "#fffbeb", border: `1px solid ${resultado.confidence > 70 ? "#bbf7d0" : "#fde68a"}`, borderRadius: 14, padding: "12px 16px", marginBottom: 16, display: "flex", alignItems: "center", gap: 10 }}>
                <span style={{ fontSize: 20 }}>{resultado.confidence > 70 ? "✅" : "⚠️"}</span>
                <div><p style={{ fontSize: 13, color: resultado.confidence > 70 ? "#16a34a" : "#d97706", fontWeight: 800, margin: "0 0 2px" }}>{resultado.confidence}% de confianza</p><p style={{ fontSize: 11, color: "#94a3b8", margin: 0 }}>{resultado.confidence > 70 ? "Identificación correcta" : "Verifica los datos"}</p></div>
              </div>
            )}
            {resultado.image_base64 && <img src={`data:${resultado.image_media_type};base64,${resultado.image_base64}`} style={{ width: "100%", height: 200, objectFit: "cover", borderRadius: 18, marginBottom: 16, boxShadow: "0 6px 20px rgba(0,0,0,0.12)" }} alt="resultado" />}
            <h3 style={{ fontSize: 24, fontWeight: 900, color: "#0f172a", fontFamily: "'Outfit',sans-serif", margin: "0 0 3px" }}>{resultado.name}</h3>
            {resultado.name_jp && <p style={{ fontSize: 12, color: "#94a3b8", margin: "0 0 12px", fontStyle: "italic" }}>{resultado.name_jp}</p>}
            <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginBottom: 14 }}>
              {resultado.genres?.map(g => <span key={g} style={{ fontSize: 10, background: "#eef2ff", color: "#6366f1", border: "1px solid #e0e7ff", borderRadius: 20, padding: "3px 10px", fontWeight: 700 }}>{GENERO_EMOJIS[g]||""} {g}</span>)}
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr 1fr", gap: 8, marginBottom: 14 }}>
              {[["Año",resultado.year],["Eps",resultado.episodes],["OVAs",resultado.ovas||0],["Películas",resultado.movies||0]].map(([l,v]) => (
                <div key={l} style={{ background: "#fff", borderRadius: 14, padding: 10, textAlign: "center", border: "1.5px solid #f1f5f9" }}>
                  <div style={{ fontSize: 15, fontWeight: 800, color: "#0f172a", fontFamily: "'Outfit',sans-serif" }}>{v||"?"}</div>
                  <div style={{ fontSize: 9, color: "#94a3b8", marginTop: 2, fontWeight: 600 }}>{l}</div>
                </div>
              ))}
            </div>
            {resultado.streaming?.length > 0 && (
              <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginBottom: 14 }}>
                {resultado.streaming.map(s => <span key={s} style={{ fontSize: 10, background: (STREAMING_COLORS[s]||"#6366f1")+"15", color: STREAMING_COLORS[s]||"#6366f1", border: `1px solid ${STREAMING_COLORS[s]||"#6366f1"}40`, borderRadius: 20, padding: "3px 10px", fontWeight: 700 }}>▶ {s}</span>)}
              </div>
            )}
            <div style={{ background: "#fff", borderRadius: 16, padding: 16, marginBottom: 20, border: "1.5px solid #f1f5f9" }}>
              <p style={{ fontSize: 13, color: "#374151", lineHeight: 1.7, margin: 0 }}>{resultado.synopsis || "Sin sinopsis."}</p>
            </div>
            <div style={{ display: "flex", gap: 10 }}>
              <button onClick={() => { setFase("inicio"); setResultado(null); setPreview(null); }} style={{ flex: 1, background: "#fff", border: "1.5px solid #e2e8f0", color: "#64748b", borderRadius: 14, padding: 14, cursor: "pointer", fontSize: 13, fontWeight: 700 }}>Reintentar</button>
              <button onClick={() => setFase("manual")} style={{ flex: 1, background: "#eef2ff", border: "1.5px solid #c7d2fe", color: "#6366f1", borderRadius: 14, padding: 14, cursor: "pointer", fontSize: 13, fontWeight: 700 }}>Editar</button>
              <button onClick={confirmar} style={{ flex: 2, background: "linear-gradient(135deg,#818cf8,#6366f1)", border: "none", color: "#fff", borderRadius: 14, padding: 14, cursor: "pointer", fontSize: 14, fontWeight: 800, boxShadow: "0 4px 16px rgba(99,102,241,0.4)" }}>✓ Agregar</button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

// ─── Pantalla Inicio ──────────────────────────────────────────────────────────
function HomeScreen({ lista, onSelect, user, onLogout }) {
  const recientes = [...lista].sort((a, b) => new Date(b.added_at) - new Date(a.added_at)).slice(0, 12);
  const viendo = lista.filter(a => a.watch_status === "watching");
  const favoritos = lista.filter(a => a.is_favorite);
  const completados = lista.filter(a => a.watch_status === "completed");

  const Section = ({ titulo, emoji, items }) => items.length === 0 ? null : (
    <div style={{ marginBottom: 28 }}>
      <h3 style={{ fontSize: 16, fontWeight: 800, color: "#0f172a", fontFamily: "'Outfit',sans-serif", margin: "0 0 14px", padding: "0 20px" }}>{emoji} {titulo}</h3>
      <div style={{ display: "flex", gap: 12, overflowX: "auto", padding: "4px 20px 6px", scrollbarWidth: "none" }}>
        {items.map(a => <div key={a.id} style={{ minWidth: 148, maxWidth: 148 }}><AnimeCard anime={a} onClick={onSelect} compact /></div>)}
      </div>
    </div>
  );

  return (
    <div style={{ paddingTop: 24, paddingBottom: 20 }}>
      <div style={{ padding: "0 20px 24px" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 14, marginBottom: 8 }}>
          <div style={{ width: 52, height: 52, background: "linear-gradient(135deg,#818cf8,#6366f1)", borderRadius: 16, display: "flex", alignItems: "center", justifyContent: "center", boxShadow: "0 4px 14px rgba(99,102,241,0.4)" }}>
            <span style={{ fontSize: 26 }}>⛩️</span>
          </div>
          <div style={{ flex: 1 }}>
            <h1 style={{ margin: 0, fontSize: 28, fontWeight: 900, color: "#0f172a", fontFamily: "'Outfit',sans-serif", lineHeight: 1 }}>AnimeVault</h1>
            <p style={{ margin: 0, fontSize: 11, color: "#6366f1", fontWeight: 800, letterSpacing: 2 }}>MI COLECCIÓN</p>
          </div>
          <button onClick={onLogout} style={{ background: "#f1f5f9", border: "none", borderRadius: 12, width: 38, height: 38, display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", color: "#94a3b8" }}><Icons.LogOut /></button>
        </div>
        <p style={{ margin: 0, fontSize: 13, color: "#94a3b8" }}>👋 {user?.email} • {lista.length} anime</p>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr 1fr", gap: 10, padding: "0 20px", marginBottom: 28 }}>
        {[{ label: "Viendo", value: viendo.length, color: "#f59e0b", bg: "#fffbeb", icon: "▶️" },{ label: "Completo", value: completados.length, color: "#22c55e", bg: "#f0fdf4", icon: "✅" },{ label: "Por ver", value: lista.filter(a => a.watch_status === "unwatched").length, color: "#94a3b8", bg: "#f8fafc", icon: "🕐" },{ label: "Favoritos", value: favoritos.length, color: "#6366f1", bg: "#eef2ff", icon: "⭐" }].map(s => (
          <div key={s.label} style={{ background: s.bg, borderRadius: 16, padding: "12px 6px", textAlign: "center", border: `1.5px solid ${s.color}25` }} onMouseEnter={e => e.currentTarget.style.transform="scale(1.04)"} onMouseLeave={e => e.currentTarget.style.transform="scale(1)"} style={{ background: s.bg, borderRadius: 16, padding: "12px 6px", textAlign: "center", border: `1.5px solid ${s.color}25`, transition: "transform 0.2s" }}>
            <div style={{ fontSize: 16, marginBottom: 3 }}>{s.icon}</div>
            <div style={{ fontSize: 20, fontWeight: 900, color: s.color, fontFamily: "'Outfit',sans-serif", lineHeight: 1 }}>{s.value}</div>
            <div style={{ fontSize: 9, color: s.color, fontWeight: 700, marginTop: 2 }}>{s.label}</div>
          </div>
        ))}
      </div>

      {lista.length === 0 ? (
        <div style={{ textAlign: "center", padding: "50px 30px" }}>
          <div style={{ fontSize: 80, marginBottom: 20 }}>🎌</div>
          <h3 style={{ color: "#0f172a", fontFamily: "'Outfit',sans-serif", margin: "0 0 10px", fontSize: 20 }}>¡Bienvenido!</h3>
          <p style={{ color: "#64748b", lineHeight: 1.7, fontSize: 14, margin: 0 }}>Tu biblioteca está vacía. Toca el <span style={{ color: "#6366f1", fontWeight: 800 }}>+</span> para agregar tu primer anime.</p>
        </div>
      ) : (
        <>
          <Section titulo="Viendo ahora" emoji="▶️" items={viendo} />
          <Section titulo="Favoritos" emoji="⭐" items={favoritos} />
          <Section titulo="Recientes" emoji="🕐" items={recientes} />
          <Section titulo="Completados" emoji="✅" items={completados} />
        </>
      )}
    </div>
  );
}

// ─── Pantalla Biblioteca ──────────────────────────────────────────────────────
function LibraryScreen({ lista, onSelect }) {
  const [filtro, setFiltro] = useState("all");
  const [genero, setGenero] = useState("all");
  const [query, setQuery] = useState("");
  const [sortBy, setSortBy] = useState("recent");

  let filtrados = lista.filter(a => {
    const mS = filtro === "all" ? true : filtro === "favorite" ? a.is_favorite : a.watch_status === filtro;
    const mG = genero === "all" ? true : a.genres?.includes(genero);
    const mQ = !query.trim() ? true : a.name.toLowerCase().includes(query.toLowerCase());
    return mS && mG && mQ;
  });
  if (sortBy === "name") filtrados = [...filtrados].sort((a,b) => a.name.localeCompare(b.name));
  else if (sortBy === "rating") filtrados = [...filtrados].sort((a,b) => (b.rating||0)-(a.rating||0));
  else if (sortBy === "year") filtrados = [...filtrados].sort((a,b) => (b.year||0)-(a.year||0));
  else filtrados = [...filtrados].sort((a,b) => new Date(b.added_at)-new Date(a.added_at));

  return (
    <div style={{ padding: "20px 0 20px" }}>
      <h2 style={{ fontSize: 22, fontWeight: 900, color: "#0f172a", fontFamily: "'Outfit',sans-serif", margin: "0 0 18px", padding: "0 20px" }}>📚 Mi Biblioteca</h2>
      <div style={{ padding: "0 20px", marginBottom: 14 }}>
        <div style={{ position: "relative" }}>
          <div style={{ position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)", color: "#94a3b8" }}><Icons.Search /></div>
          <input value={query} onChange={e => setQuery(e.target.value)} placeholder="Buscar anime..." style={{ width: "100%", background: "#fff", border: "1.5px solid #e2e8f0", borderRadius: 14, padding: "12px 14px 12px 42px", color: "#0f172a", fontSize: 14, outline: "none", boxSizing: "border-box" }} />
        </div>
      </div>
      <div style={{ display: "flex", gap: 7, overflowX: "auto", padding: "0 20px", marginBottom: 10, scrollbarWidth: "none" }}>
        {[{key:"all",label:"Todos",icon:"📚"},{key:"watching",label:"Viendo",icon:"▶️"},{key:"completed",label:"Completado",icon:"✅"},{key:"unwatched",label:"Por ver",icon:"🕐"},{key:"dropped",label:"Abandonado",icon:"🚫"},{key:"favorite",label:"Favoritos",icon:"⭐"}].map(f => (
          <button key={f.key} onClick={() => setFiltro(f.key)} style={{ whiteSpace: "nowrap", background: filtro===f.key?"#6366f1":"#fff", color: filtro===f.key?"#fff":"#64748b", border: `1.5px solid ${filtro===f.key?"#6366f1":"#e2e8f0"}`, borderRadius: 20, padding: "7px 14px", cursor: "pointer", fontSize: 11, fontWeight: 700, transition: "all 0.2s" }}>{f.icon} {f.label}</button>
        ))}
      </div>
      <div style={{ display: "flex", gap: 6, overflowX: "auto", padding: "0 20px", marginBottom: 10, scrollbarWidth: "none" }}>
        <button onClick={() => setGenero("all")} style={{ whiteSpace: "nowrap", background: genero==="all"?"#eef2ff":"#fff", color: genero==="all"?"#6366f1":"#94a3b8", border: `1.5px solid ${genero==="all"?"#c7d2fe":"#f1f5f9"}`, borderRadius: 20, padding: "5px 13px", cursor: "pointer", fontSize: 10, fontWeight: 700 }}>Todos</button>
        {GENEROS.map(g => <button key={g} onClick={() => setGenero(g)} style={{ whiteSpace: "nowrap", background: genero===g?"#eef2ff":"#fff", color: genero===g?"#6366f1":"#94a3b8", border: `1.5px solid ${genero===g?"#c7d2fe":"#f1f5f9"}`, borderRadius: 20, padding: "5px 13px", cursor: "pointer", fontSize: 10, fontWeight: 700 }}>{GENERO_EMOJIS[g]} {g}</button>)}
      </div>
      <div style={{ display: "flex", gap: 6, overflowX: "auto", padding: "0 20px", marginBottom: 14, scrollbarWidth: "none" }}>
        <span style={{ fontSize: 11, color: "#94a3b8", fontWeight: 700, whiteSpace: "nowrap", alignSelf: "center" }}>Ordenar:</span>
        {[{key:"recent",label:"Reciente"},{key:"name",label:"A-Z"},{key:"rating",label:"Rating"},{key:"year",label:"Año"}].map(s => <button key={s.key} onClick={() => setSortBy(s.key)} style={{ whiteSpace: "nowrap", background: sortBy===s.key?"#0f172a":"#fff", color: sortBy===s.key?"#fff":"#94a3b8", border: `1.5px solid ${sortBy===s.key?"#0f172a":"#f1f5f9"}`, borderRadius: 20, padding: "5px 12px", cursor: "pointer", fontSize: 10, fontWeight: 700, transition: "all 0.2s" }}>{s.label}</button>)}
      </div>
      <p style={{ fontSize: 12, color: "#94a3b8", margin: "0 0 14px", padding: "0 20px", fontWeight: 600 }}>{filtrados.length} resultado{filtrados.length !== 1 ? "s" : ""}</p>
      {filtrados.length === 0
        ? <div style={{ textAlign: "center", padding: 50, color: "#94a3b8" }}><div style={{ fontSize: 52, marginBottom: 12 }}>🔍</div><p>No se encontraron anime</p></div>
        : <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, padding: "0 20px" }}>{filtrados.map(a => <AnimeCard key={a.id} anime={a} onClick={onSelect} compact />)}</div>
      }
    </div>
  );
}

// ─── Pantalla Géneros ─────────────────────────────────────────────────────────
function GenresScreen({ lista, onSelect }) {
  const [sel, setSel] = useState(null);
  const porGenero = GENEROS.reduce((acc,g) => { const items = lista.filter(a => a.genres?.includes(g)); if (items.length>0) acc[g]=items; return acc; }, {});
  if (sel) return (
    <div style={{ padding: "20px 0 20px" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 12, padding: "0 20px", marginBottom: 18 }}>
        <button onClick={() => setSel(null)} style={{ background: "#f1f5f9", border: "none", borderRadius: 12, width: 38, height: 38, display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", color: "#374151" }}><Icons.Back /></button>
        <h2 style={{ margin: 0, fontSize: 20, fontWeight: 900, color: "#0f172a", fontFamily: "'Outfit',sans-serif" }}>{GENERO_EMOJIS[sel]} {sel}</h2>
        <span style={{ marginLeft: "auto", fontSize: 12, color: "#94a3b8", fontWeight: 600 }}>{(porGenero[sel]||[]).length} anime</span>
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, padding: "0 20px" }}>
        {(porGenero[sel]||[]).map(a => <AnimeCard key={a.id} anime={a} onClick={onSelect} compact />)}
      </div>
    </div>
  );
  return (
    <div style={{ padding: "20px 20px 20px" }}>
      <h2 style={{ fontSize: 22, fontWeight: 900, color: "#0f172a", fontFamily: "'Outfit',sans-serif", margin: "0 0 18px" }}>🗂️ Géneros</h2>
      {Object.keys(porGenero).length === 0
        ? <div style={{ textAlign: "center", padding: 60 }}><div style={{ fontSize: 56, marginBottom: 14 }}>🗂️</div><p style={{ color: "#94a3b8", fontSize: 14 }}>Agrega anime para ver géneros</p></div>
        : <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
            {Object.entries(porGenero).sort((a,b) => b[1].length-a[1].length).map(([g, items]) => (
              <button key={g} onClick={() => setSel(g)} style={{ background: "#fff", border: "1.5px solid #f1f5f9", borderRadius: 18, padding: "18px 14px", cursor: "pointer", textAlign: "left", transition: "all 0.22s cubic-bezier(0.34,1.56,0.64,1)", boxShadow: "0 2px 8px rgba(0,0,0,0.05)" }} onMouseEnter={e => { e.currentTarget.style.borderColor="#c7d2fe"; e.currentTarget.style.transform="translateY(-2px)"; }} onMouseLeave={e => { e.currentTarget.style.borderColor="#f1f5f9"; e.currentTarget.style.transform="translateY(0)"; }}>
                <div style={{ fontSize: 30, marginBottom: 8 }}>{GENERO_EMOJIS[g]||"🎬"}</div>
                <div style={{ fontSize: 13, fontWeight: 800, color: "#0f172a", fontFamily: "'Outfit',sans-serif", marginBottom: 4 }}>{g}</div>
                <div style={{ fontSize: 11, color: "#6366f1", fontWeight: 700, marginBottom: 8 }}>{items.length} anime</div>
                <div style={{ height: 3, background: "#f1f5f9", borderRadius: 4 }}>
                  <div style={{ height: "100%", width: `${Math.min(100,(items.length/Math.max(...Object.values(porGenero).map(x=>x.length)))*100)}%`, background: "linear-gradient(90deg,#818cf8,#6366f1)", borderRadius: 4 }} />
                </div>
              </button>
            ))}
          </div>
      }
    </div>
  );
}

// ─── Pantalla Estadísticas + Historial ───────────────────────────────────────
function StatsScreen({ lista, userId }) {
  const [historial, setHistorial] = useState([]);
  const [tabActivo, setTabActivo] = useState("stats");

  useEffect(() => {
    if (userId && tabActivo === "historial") {
      supabase.from("search_history").select("*").eq("user_id", userId).order("searched_at", { ascending: false }).limit(30)
        .then(({ data }) => setHistorial(data || []));
    }
  }, [userId, tabActivo]);

  const totalEp = lista.reduce((s,a) => s+(a.watched_episodes||0), 0);
  const completados = lista.filter(a => a.watch_status==="completed");
  const conRating = lista.filter(a => a.rating);
  const avgRating = conRating.length ? (conRating.reduce((s,a) => s+Number(a.rating),0)/conRating.length).toFixed(1) : "—";
  const topGeneros = Object.entries(GENEROS.reduce((acc,g) => { acc[g]=lista.filter(a=>a.genres?.includes(g)).length; return acc; },{})).filter(([,v])=>v>0).sort((a,b)=>b[1]-a[1]).slice(0,6);

  return (
    <div style={{ padding: "20px 20px 20px" }}>
      <div style={{ display: "flex", gap: 2, background: "#f1f5f9", borderRadius: 14, padding: 4, marginBottom: 20 }}>
        {[["stats","📊 Stats"],["historial","🕐 Historial"]].map(([key,label]) => (
          <button key={key} onClick={() => setTabActivo(key)} style={{ flex: 1, padding: "9px 0", border: "none", cursor: "pointer", borderRadius: 10, background: tabActivo===key?"#fff":"transparent", color: tabActivo===key?"#6366f1":"#94a3b8", fontWeight: 800, fontSize: 12, boxShadow: tabActivo===key?"0 1px 6px rgba(0,0,0,0.1)":"none", transition: "all 0.2s" }}>{label}</button>
        ))}
      </div>

      {tabActivo === "stats" && (
        <>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginBottom: 24 }}>
            {[{ icon:"📚",label:"Total anime",value:lista.length,bg:"#f8fafc",color:"#0f172a" },{ icon:"▶️",label:"Episodios vistos",value:totalEp,bg:"#eef2ff",color:"#6366f1" },{ icon:"✅",label:"Completados",value:completados.length,bg:"#f0fdf4",color:"#22c55e" },{ icon:"⭐",label:"Rating promedio",value:avgRating,bg:"#fffbeb",color:"#f59e0b" },{ icon:"🚫",label:"Abandonados",value:lista.filter(a=>a.watch_status==="dropped").length,bg:"#fff1f2",color:"#ef4444" },{ icon:"▶️",label:"Viendo",value:lista.filter(a=>a.watch_status==="watching").length,bg:"#fffbeb",color:"#f59e0b" }].map(s => (
              <div key={s.label} style={{ background: s.bg, borderRadius: 18, padding: "16px 14px", textAlign: "center", border: "1.5px solid #f1f5f9" }}>
                <div style={{ fontSize: 24, marginBottom: 6 }}>{s.icon}</div>
                <div style={{ fontSize: 26, fontWeight: 900, color: s.color, fontFamily: "'Outfit',sans-serif", lineHeight: 1 }}>{s.value}</div>
                <div style={{ fontSize: 10, color: "#94a3b8", marginTop: 4, fontWeight: 600 }}>{s.label}</div>
              </div>
            ))}
          </div>
          {topGeneros.length > 0 && (
            <>
              <h3 style={{ fontSize: 15, fontWeight: 800, color: "#0f172a", fontFamily: "'Outfit',sans-serif", margin: "0 0 14px" }}>Géneros favoritos</h3>
              <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                {topGeneros.map(([g, count]) => (
                  <div key={g} style={{ background: "#fff", borderRadius: 14, padding: "12px 16px", border: "1.5px solid #f1f5f9" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
                      <span style={{ fontSize: 13, fontWeight: 700, color: "#0f172a" }}>{GENERO_EMOJIS[g]} {g}</span>
                      <span style={{ fontSize: 12, color: "#6366f1", fontWeight: 800 }}>{count}</span>
                    </div>
                    <div style={{ height: 6, background: "#f1f5f9", borderRadius: 4 }}>
                      <div style={{ height: "100%", width: `${(count/(topGeneros[0]?.[1]||1))*100}%`, background: "linear-gradient(90deg,#818cf8,#6366f1)", borderRadius: 4 }} />
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}
        </>
      )}

      {tabActivo === "historial" && (
        <div>
          {historial.length === 0
            ? <div style={{ textAlign: "center", padding: 60 }}><div style={{ fontSize: 52, marginBottom: 14 }}>🕐</div><p style={{ color: "#94a3b8" }}>Sin historial de búsquedas</p></div>
            : historial.map(h => (
              <div key={h.id} style={{ background: "#fff", borderRadius: 14, padding: "12px 16px", marginBottom: 10, border: "1.5px solid #f1f5f9", display: "flex", alignItems: "center", gap: 12 }}>
                <div style={{ width: 36, height: 36, background: "#eef2ff", borderRadius: 10, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 18, flexShrink: 0 }}>🔍</div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <p style={{ margin: 0, fontSize: 13, fontWeight: 700, color: "#0f172a", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{h.query}</p>
                  {h.result_name && <p style={{ margin: 0, fontSize: 11, color: "#6366f1", fontWeight: 600 }}>→ {h.result_name}</p>}
                </div>
                <span style={{ fontSize: 10, color: "#94a3b8", whiteSpace: "nowrap", flexShrink: 0 }}>{new Date(h.searched_at).toLocaleDateString("es-MX")}</span>
              </div>
            ))
          }
        </div>
      )}
    </div>
  );
}

// ─── App Principal ────────────────────────────────────────────────────────────
export default function App() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState("inicio");
  const [lista, setLista] = useState([]);
  const [seleccionado, setSeleccionado] = useState(null);
  const [mostrarAgregar, setMostrarAgregar] = useState(false);

  // ── Auth listener
  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user || null);
      setLoading(false);
    });
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user || null);
    });
    return () => subscription.unsubscribe();
  }, []);

  // ── Cargar animes desde Supabase
  useEffect(() => {
    if (!user) return;
    supabase.from("animes").select("*").eq("user_id", user.id).order("added_at", { ascending: false })
      .then(({ data }) => setLista(data || []));
  }, [user]);

  const agregarAnime = useCallback(async (anime) => {
    const { data, error } = await supabase.from("animes").insert([{ ...anime, user_id: user.id }]).select().single();
    if (!error && data) setLista(prev => [data, ...prev]);
  }, [user]);

  const actualizarAnime = useCallback(async (actualizado) => {
    const { data, error } = await supabase.from("animes").update(actualizado).eq("id", actualizado.id).select().single();
    if (!error && data) {
      setLista(prev => prev.map(a => a.id === data.id ? data : a));
      setSeleccionado(data);
    }
  }, []);

  const eliminarAnime = useCallback(async (id) => {
    await supabase.from("animes").delete().eq("id", id);
    setLista(prev => prev.filter(a => a.id !== id));
  }, []);

  const handleLogout = async () => {
    await supabase.auth.signOut();
    setLista([]); setUser(null); setTab("inicio");
  };

  const tabs = [
    { key: "inicio", label: "Inicio", icon: <Icons.Home /> },
    { key: "biblioteca", label: "Biblioteca", icon: <Icons.List /> },
    { key: "generos", label: "Géneros", icon: <Icons.Grid /> },
    { key: "stats", label: "Stats", icon: <Icons.Stats /> },
  ];

  if (loading) return (
    <div style={{ minHeight: "100dvh", display: "flex", alignItems: "center", justifyContent: "center", background: "linear-gradient(135deg,#eef2ff,#fce7f3)" }}>
      <div style={{ textAlign: "center" }}>
        <div style={{ fontSize: 60, marginBottom: 16 }}>⛩️</div>
        <div style={{ width: 40, height: 40, border: "4px solid #e0e7ff", borderTop: "4px solid #6366f1", borderRadius: "50%", animation: "spin 1s linear infinite", margin: "0 auto" }} />
      </div>
    </div>
  );

  if (!user) return <AuthScreen onAuth={setUser} />;

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Nunito:wght@400;500;600;700;800;900&family=Outfit:wght@700;800;900&display=swap');
        :root { --font-display:'Outfit',sans-serif; --font-body:'Nunito',sans-serif; }
        * { box-sizing:border-box; margin:0; padding:0; -webkit-tap-highlight-color:transparent; }
        html,body { background:#f8fafc; height:100%; overscroll-behavior:none; font-family:var(--font-body); }
        ::-webkit-scrollbar { display:none; }
        input,button,textarea { font-family:var(--font-body); }
        @keyframes spin { to { transform:rotate(360deg); } }
        @keyframes fadeIn { from { opacity:0; } to { opacity:1; } }
        @keyframes slideUp { from { opacity:0; transform:translateY(30px); } to { opacity:1; transform:translateY(0); } }
        input::placeholder,textarea::placeholder { color:#94a3b8; }
        button:active { transform:scale(0.96) !important; }
      `}</style>

      <div style={{ minHeight: "100dvh", background: "#f8fafc", display: "flex", flexDirection: "column", maxWidth: 480, margin: "0 auto" }}>
        <div style={{ flex: 1, overflowY: "auto", paddingBottom: 80 }}>
          {tab === "inicio" && <HomeScreen lista={lista} onSelect={setSeleccionado} user={user} onLogout={handleLogout} />}
          {tab === "biblioteca" && <LibraryScreen lista={lista} onSelect={setSeleccionado} />}
          {tab === "generos" && <GenresScreen lista={lista} onSelect={setSeleccionado} />}
          {tab === "stats" && <StatsScreen lista={lista} userId={user?.id} />}
        </div>

        {/* Nav bar */}
        <div style={{ position: "fixed", bottom: 0, left: "50%", transform: "translateX(-50%)", width: "100%", maxWidth: 480, background: "rgba(255,255,255,0.97)", backdropFilter: "blur(20px)", borderTop: "1px solid #f1f5f9", boxShadow: "0 -4px 24px rgba(0,0,0,0.08)", zIndex: 100, display: "grid", gridTemplateColumns: "1fr 1fr 72px 1fr 1fr", alignItems: "center", height: 66, paddingBottom: "env(safe-area-inset-bottom,0px)" }}>
          {tabs.slice(0,2).map(t => (
            <button key={t.key} onClick={() => setTab(t.key)} style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 3, background: "none", border: "none", cursor: "pointer", color: tab===t.key?"#6366f1":"#94a3b8", padding: "8px 0", transition: "color 0.2s" }}>
              {t.icon}<span style={{ fontSize: 9, fontWeight: 800, letterSpacing: 0.3 }}>{t.label}</span>
            </button>
          ))}
          <div style={{ position: "relative", display: "flex", justifyContent: "center" }}>
            <button onClick={() => setMostrarAgregar(true)} style={{ position: "absolute", bottom: 10, background: "linear-gradient(135deg,#818cf8,#6366f1)", border: "4px solid #f8fafc", borderRadius: "50%", width: 60, height: 60, display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", color: "#fff", boxShadow: "0 6px 20px rgba(99,102,241,0.5)", transition: "transform 0.2s,box-shadow 0.2s" }} onMouseEnter={e => { e.currentTarget.style.transform="scale(1.1)"; }} onMouseLeave={e => { e.currentTarget.style.transform="scale(1)"; }}>
              <Icons.Plus />
            </button>
          </div>
          {tabs.slice(2).map(t => (
            <button key={t.key} onClick={() => setTab(t.key)} style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 3, background: "none", border: "none", cursor: "pointer", color: tab===t.key?"#6366f1":"#94a3b8", padding: "8px 0", transition: "color 0.2s" }}>
              {t.icon}<span style={{ fontSize: 9, fontWeight: 800, letterSpacing: 0.3 }}>{t.label}</span>
            </button>
          ))}
        </div>
      </div>

      {mostrarAgregar && <AddScreen onAdd={agregarAnime} onClose={() => setMostrarAgregar(false)} userId={user?.id} />}
      {seleccionado && <AnimeModal anime={seleccionado} onClose={() => setSeleccionado(null)} onUpdate={actualizarAnime} onDelete={eliminarAnime} />}
    </>
  );
}