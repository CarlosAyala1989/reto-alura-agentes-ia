"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowUp, BookOpen, CheckCircle2, FileText, LoaderCircle, Plus, Sparkles, Upload, X } from "lucide-react";
import type { ChatMessage, ChatSource, DocumentCategory, DocumentRecord } from "@/lib/types";
import { DOCUMENT_CATEGORIES } from "@/lib/types";

const sampleQuestions = [
  "¿Cuántos días de vacaciones tenemos?",
  "¿Cuál es el proceso para solicitar un reembolso?",
  "¿Qué debo hacer ante un incidente de seguridad?",
];

const formatBytes = (bytes: number) => {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
};

function SourceCards({ sources }: { sources: ChatSource[] }) {
  if (!sources.length) return null;
  return (
    <div className="source-list">
      <div className="source-heading"><BookOpen size={14} /> Fuentes consultadas</div>
      {sources.map((source) => (
        <div className="source-card" key={`${source.documentId}-${source.locator}`}>
          <div className="source-card-title"><FileText size={14} /> {source.documentName}</div>
          <div className="source-card-meta">{source.category} · {source.locator}</div>
          <div className="source-card-excerpt">{source.excerpt}…</div>
        </div>
      ))}
    </div>
  );
}

function RichLine({ line }: { line: string }) {
  return <>{line.split(/(\*\*[^*]+\*\*)/g).map((part, index) => part.startsWith("**") && part.endsWith("**") ? <strong key={index}>{part.slice(2, -2)}</strong> : <span key={index}>{part}</span>)}</>;
}

export default function Home() {
  const [documents, setDocuments] = useState<DocumentRecord[]>([]);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [question, setQuestion] = useState("");
  const [category, setCategory] = useState<DocumentCategory>("General");
  const [uploading, setUploading] = useState(false);
  const [asking, setAsking] = useState(false);
  const [notice, setNotice] = useState<{ kind: "success" | "error"; text: string } | null>(null);
  const [conversationId, setConversationId] = useState<string>();
  const fileInput = useRef<HTMLInputElement>(null);
  const endOfChat = useRef<HTMLDivElement>(null);

  const loadDocuments = async () => {
    const response = await fetch("/api/documents", { cache: "no-store" });
    if (response.ok) setDocuments((await response.json()).documents);
  };

  useEffect(() => { void loadDocuments(); }, []);
  useEffect(() => { endOfChat.current?.scrollIntoView({ behavior: "smooth" }); }, [messages, asking]);

  const upload = async (file: File) => {
    setUploading(true);
    setNotice(null);
    const form = new FormData();
    form.append("file", file);
    form.append("category", category);
    try {
      const response = await fetch("/api/documents", { method: "POST", body: form });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "No se pudo cargar el documento.");
      await loadDocuments();
      setNotice({ kind: "success", text: `${file.name} ya está disponible para el agente.` });
    } catch (error) {
      setNotice({ kind: "error", text: error instanceof Error ? error.message : "No se pudo cargar el documento." });
    } finally {
      setUploading(false);
      if (fileInput.current) fileInput.current.value = "";
    }
  };

  const ask = async (event?: React.FormEvent) => {
    event?.preventDefault();
    const currentQuestion = question.trim();
    if (!currentQuestion || asking) return;
    setQuestion("");
    setNotice(null);
    setMessages((current) => [...current, { role: "user", content: currentQuestion }]);
    setAsking(true);
    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: currentQuestion, conversationId }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "No se pudo generar la respuesta.");
      setConversationId(data.conversationId);
      setMessages((current) => [...current, { role: "assistant", content: data.answer, sources: data.sources }]);
    } catch (error) {
      setNotice({ kind: "error", text: error instanceof Error ? error.message : "No se pudo generar la respuesta." });
    } finally {
      setAsking(false);
    }
  };

  const newConversation = () => {
    setMessages([]);
    setConversationId(undefined);
    setNotice(null);
  };

  return (
    <main className="app-shell">
      <aside className="sidebar">
        <div className="brand"><div className="brand-mark"><Sparkles size={18} /></div><div><div className="brand-name">Nexo</div><div className="brand-subtitle">Knowledge agent</div></div></div>
        <button className="new-chat" onClick={newConversation}><Plus size={17} /> Nueva conversación</button>
        <div className="sidebar-section">
          <div className="section-label">Base de conocimiento <span>{documents.filter((document) => document.status === "ready").length}</span></div>
          <div className="document-list">
            {documents.length ? documents.slice(0, 8).map((document) => (
              <div className="document-row" key={document.id}>
                <div className="document-icon"><FileText size={15} /></div>
                <div className="document-info"><div className="document-name" title={document.name}>{document.name}</div><div className="document-meta">{document.category} · {formatBytes(document.sizeBytes)}</div></div>
                {document.status === "ready" ? <CheckCircle2 className="status-ready" size={14} /> : <LoaderCircle className="spin" size={14} />}
              </div>
            )) : <div className="empty-documents">Aún no hay documentos.<br />Carga el primero para comenzar.</div>}
          </div>
        </div>
        <div className="sidebar-footer"><div className="online-dot" /> Agente disponible <span>v1.0</span></div>
      </aside>

      <section className="workspace">
        <header className="topbar"><div><div className="eyebrow">Asistente corporativo</div><div className="topbar-title">Conocimiento interno</div></div><div className="header-status"><span className="online-dot" /> Operativo</div></header>
        <div className="content-grid">
          <section className="chat-panel">
            <div className="chat-scroll">
              {!messages.length ? <div className="welcome">
                <div className="welcome-orb"><Sparkles size={29} /></div>
                <div className="welcome-kicker">Hola, soy Nexo</div>
                <h1>Tu conocimiento interno,<br /><em>en una conversación.</em></h1>
                <p>Pregunta sobre políticas, procesos, beneficios o cualquier documento de la organización. Respondo con fuentes para que puedas verificar cada dato.</p>
                <div className="question-grid">{sampleQuestions.map((sample) => <button key={sample} onClick={() => setQuestion(sample)}>{sample}<ArrowUp size={14} /></button>)}</div>
              </div> : <div className="messages">{messages.map((message, index) => <div className={`message-row ${message.role}`} key={`${message.role}-${index}`}>
                {message.role === "assistant" && <div className="message-avatar"><Sparkles size={14} /></div>}
                <div className="message-body"><div className="message-label">{message.role === "assistant" ? "Nexo" : "Tú"}</div><div className="message-content">{message.content.split("\n").map((line, lineIndex, lines) => <span key={lineIndex}><RichLine line={line} />{lineIndex < lines.length - 1 && <br />}</span>)}</div>{message.sources && <SourceCards sources={message.sources} />}</div>
              </div>)}</div>}
              {asking && <div className="message-row assistant"><div className="message-avatar"><Sparkles size={14} /></div><div className="message-body"><div className="message-label">Nexo</div><div className="typing"><span /><span /><span /></div></div></div>}
              <div ref={endOfChat} />
            </div>
            <form className="composer" onSubmit={ask}><div className="composer-inner"><textarea value={question} onChange={(event) => setQuestion(event.target.value)} placeholder="Pregunta sobre la organización…" rows={1} onKeyDown={(event) => { if (event.key === "Enter" && !event.shiftKey) { event.preventDefault(); void ask(); } }} /><button aria-label="Enviar pregunta" disabled={!question.trim() || asking}><ArrowUp size={18} /></button></div><div className="composer-hint">Nexo responde únicamente con base en los documentos cargados · Enter para enviar</div></form>
          </section>

          <aside className="upload-panel">
            <div className="panel-heading"><div><div className="eyebrow">Administración</div><h2>Agregar conocimiento</h2></div><BookOpen size={19} /></div>
            <p className="panel-description">Carga documentos internos para que Nexo pueda consultarlos en sus respuestas.</p>
            <div className="upload-box" onClick={() => fileInput.current?.click()} onDragOver={(event) => event.preventDefault()} onDrop={(event) => { event.preventDefault(); const file = event.dataTransfer.files[0]; if (file) void upload(file); }}><input ref={fileInput} type="file" hidden accept=".pdf,.docx,.xlsx,.xls,.pptx,.md,.markdown,.csv,.json,.html,.htm" onChange={(event) => { const file = event.target.files?.[0]; if (file) void upload(file); }} /><div className="upload-icon"><Upload size={18} /></div><strong>{uploading ? "Procesando documento…" : "Haz clic o arrastra un archivo"}</strong><span>PDF, Word, Excel, PowerPoint, Markdown, CSV, JSON o HTML</span></div>
            <label className="field-label" htmlFor="category">Categoría del documento</label><select id="category" value={category} onChange={(event) => setCategory(event.target.value as DocumentCategory)}>{DOCUMENT_CATEGORIES.map((item) => <option key={item}>{item}</option>)}</select>
            {notice && <div className={`notice ${notice.kind}`}><span>{notice.text}</span><button onClick={() => setNotice(null)} aria-label="Cerrar aviso"><X size={14} /></button></div>}
            <div className="format-note"><FileText size={15} /><div><strong>Procesamiento automático</strong><span>Extraemos el contenido y lo dividimos en fragmentos verificables.</span></div></div>
            <div className="stats"><div><strong>{documents.length}</strong><span>Documentos</span></div><div><strong>{new Set(documents.map((document) => document.category)).size}</strong><span>Categorías</span></div><div><strong>8+</strong><span>Formatos</span></div></div>
          </aside>
        </div>
      </section>
    </main>
  );
}
