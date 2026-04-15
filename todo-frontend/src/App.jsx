import { useState, useEffect, useRef } from "react";

const API = "http://localhost:3001/api";

const PRIORITY_CONFIG = {
  high:   { label: "High",   color: "#e24b4a", bg: "#fcebeb" },
  medium: { label: "Medium", color: "#ba7517", bg: "#faeeda" },
  low:    { label: "Low",    color: "#3b6d11", bg: "#eaf3de" },
};

function priorityOrder(p) { return { high: 0, medium: 1, low: 2 }[p] ?? 1; }

// ── Modal ──────────────────────────────────────────────────────────────────
function TaskModal({ task, onClose, onSaved }) {
  const [title, setTitle]       = useState(task?.title || "");
  const [notes, setNotes]       = useState(task?.notes || "");
  const [priority, setPriority] = useState(task?.priority || "medium");
  const [imgPreview, setImgPreview] = useState(task?.image ? `${API.replace("/api","")}${task.image}` : null);
  const [imgFile, setImgFile]   = useState(null);
  const [saving, setSaving]     = useState(false);
  const [error, setError]       = useState("");
  const fileRef = useRef();
  const isEdit = !!task;

  function handleImage(e) {
    const file = e.target.files[0];
    if (!file) return;
    setImgFile(file);
    setImgPreview(URL.createObjectURL(file));
  }

  async function handleSubmit() {
    if (!title.trim()) { setError("Title is required"); return; }
    setSaving(true); setError("");
    try {
      const fd = new FormData();
      fd.append("title", title.trim());
      fd.append("notes", notes);
      fd.append("priority", priority);
      if (imgFile) fd.append("image", imgFile);

      const url  = isEdit ? `${API}/tasks/${task.id}` : `${API}/tasks`;
      const method = isEdit ? "PUT" : "POST";
      const res  = await fetch(url, { method, body: fd });
      if (!res.ok) throw new Error((await res.json()).error || "Error");
      const saved = await res.json();
      onSaved(saved, isEdit);
      onClose();
    } catch (e) { setError(e.message); }
    finally { setSaving(false); }
  }

  return (
    <div onClick={onClose} style={{
      position:"fixed",inset:0,background:"rgba(0,0,0,0.45)",
      display:"flex",alignItems:"center",justifyContent:"center",zIndex:1000,padding:"1rem"
    }}>
      <div onClick={e=>e.stopPropagation()} style={{
        background:"#fff",borderRadius:16,width:"100%",maxWidth:480,
        boxShadow:"0 20px 60px rgba(0,0,0,0.18)",overflow:"hidden"
      }}>
        {/* Header */}
        <div style={{
          padding:"1.25rem 1.5rem",borderBottom:"1px solid #f0ede8",
          display:"flex",alignItems:"center",justifyContent:"space-between"
        }}>
          <h2 style={{fontFamily:"'Playfair Display',serif",fontSize:20,fontWeight:600,color:"#1a1a1a"}}>
            {isEdit ? "Edit Task" : "New Task"}
          </h2>
          <button onClick={onClose} style={{
            background:"none",border:"none",fontSize:20,cursor:"pointer",
            color:"#aaa",lineHeight:1,padding:4
          }}>✕</button>
        </div>

        {/* Body */}
        <div style={{padding:"1.5rem"}}>
          {error && (
            <div style={{background:"#fcebeb",color:"#a32d2d",padding:"8px 12px",
              borderRadius:8,marginBottom:12,fontSize:13}}>
              {error}
            </div>
          )}

          <label style={labelStyle}>Task Title *</label>
          <input
            value={title} onChange={e=>setTitle(e.target.value)}
            onKeyDown={e=>e.key==="Enter"&&handleSubmit()}
            placeholder="What needs to be done?"
            style={inputStyle}
            autoFocus
          />

          <label style={labelStyle}>Notes / Description</label>
          <textarea
            value={notes} onChange={e=>setNotes(e.target.value)}
            placeholder="Add details, links, or context..."
            rows={3}
            style={{...inputStyle,resize:"vertical",lineHeight:1.6}}
          />

          <label style={labelStyle}>Priority</label>
          <div style={{display:"flex",gap:8,marginBottom:16}}>
            {["low","medium","high"].map(p=>{
              const cfg = PRIORITY_CONFIG[p];
              const sel = priority===p;
              return (
                <button key={p} onClick={()=>setPriority(p)} style={{
                  flex:1,padding:"8px 0",border:`1.5px solid ${sel?cfg.color:"#e8e4df"}`,
                  borderRadius:8,background:sel?cfg.bg:"transparent",
                  color:sel?cfg.color:"#888",fontWeight:sel?600:400,
                  fontSize:13,cursor:"pointer",fontFamily:"'DM Sans',sans-serif",
                  transition:"all 0.15s"
                }}>
                  {cfg.label}
                </button>
              );
            })}
          </div>

          <label style={labelStyle}>Image Attachment</label>
          <div
            onClick={()=>fileRef.current.click()}
            style={{
              border:"1.5px dashed #d4cfc8",borderRadius:10,padding:"1rem",
              textAlign:"center",cursor:"pointer",marginBottom:16,
              background:"#faf9f7",transition:"border-color 0.15s"
            }}
            onMouseEnter={e=>e.currentTarget.style.borderColor="#b0a89e"}
            onMouseLeave={e=>e.currentTarget.style.borderColor="#d4cfc8"}
          >
            {imgPreview ? (
              <img src={imgPreview} alt="preview" style={{
                maxHeight:140,maxWidth:"100%",borderRadius:6,objectFit:"cover"
              }}/>
            ) : (
              <div>
                <div style={{fontSize:24,marginBottom:4}}>🖼</div>
                <div style={{fontSize:13,color:"#999"}}>Click to attach an image</div>
                <div style={{fontSize:11,color:"#bbb",marginTop:2}}>JPEG, PNG, GIF, WebP · Max 5MB</div>
              </div>
            )}
            <input ref={fileRef} type="file" accept="image/*" onChange={handleImage} style={{display:"none"}}/>
          </div>
          {imgPreview && (
            <button onClick={()=>{setImgPreview(null);setImgFile(null)}} style={{
              fontSize:12,color:"#a32d2d",background:"none",border:"none",
              cursor:"pointer",marginTop:-12,marginBottom:8,display:"block"
            }}>
              Remove image
            </button>
          )}
        </div>

        {/* Footer */}
        <div style={{
          padding:"1rem 1.5rem",borderTop:"1px solid #f0ede8",
          display:"flex",gap:8,justifyContent:"flex-end"
        }}>
          <button onClick={onClose} style={cancelBtnStyle}>Cancel</button>
          <button onClick={handleSubmit} disabled={saving} style={{
            ...saveBtnStyle, opacity: saving ? 0.7 : 1
          }}>
            {saving ? "Saving…" : isEdit ? "Save Changes" : "Create Task"}
          </button>
        </div>
      </div>
    </div>
  );
}

// ── Task Card ──────────────────────────────────────────────────────────────
function TaskCard({ task, onToggle, onEdit, onDelete }) {
  const [expanded, setExpanded] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const cfg = PRIORITY_CONFIG[task.priority] || PRIORITY_CONFIG.medium;

  async function handleDelete() {
    if (!confirm("Delete this task?")) return;
    setDeleting(true);
    try {
      await fetch(`${API}/tasks/${task.id}`, { method:"DELETE" });
      onDelete(task.id);
    } catch { setDeleting(false); }
  }

  const hasExtras = task.notes || task.image;

  return (
    <div style={{
      background:"#fff",borderRadius:14,border:"1px solid #f0ede8",
      marginBottom:10,overflow:"hidden",
      boxShadow: task.completed ? "none" : "0 2px 8px rgba(0,0,0,0.04)",
      opacity: deleting ? 0.5 : 1,
      transition:"all 0.2s",
    }}>
      <div style={{display:"flex",alignItems:"flex-start",gap:12,padding:"14px 16px"}}>
        {/* Checkbox */}
        <button onClick={()=>onToggle(task.id)} style={{
          width:22,height:22,borderRadius:"50%",flexShrink:0,marginTop:1,
          border:`2px solid ${task.completed?"#639922":"#d4cfc8"}`,
          background: task.completed?"#639922":"transparent",
          cursor:"pointer",display:"flex",alignItems:"center",justifyContent:"center",
          transition:"all 0.2s",padding:0
        }}>
          {task.completed && <span style={{color:"#fff",fontSize:12,lineHeight:1}}>✓</span>}
        </button>

        {/* Content */}
        <div style={{flex:1,minWidth:0}}>
          <div style={{display:"flex",alignItems:"center",gap:8,flexWrap:"wrap"}}>
            <span style={{
              fontSize:15,fontWeight:500,color: task.completed?"#aaa":"#1a1a1a",
              textDecoration: task.completed?"line-through":"none",
              lineHeight:1.4,fontFamily:"'DM Sans',sans-serif"
            }}>
              {task.title}
            </span>
            <span style={{
              fontSize:11,padding:"2px 8px",borderRadius:20,fontWeight:500,
              background:cfg.bg,color:cfg.color,
            }}>
              {cfg.label}
            </span>
          </div>
          {task.notes && !expanded && (
            <div style={{fontSize:13,color:"#999",marginTop:3,
              overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>
              {task.notes}
            </div>
          )}
        </div>

        {/* Actions */}
        <div style={{display:"flex",gap:4,flexShrink:0}}>
          {hasExtras && (
            <button onClick={()=>setExpanded(e=>!e)} style={iconBtnStyle} title="Expand">
              {expanded?"▲":"▼"}
            </button>
          )}
          <button onClick={()=>onEdit(task)} style={iconBtnStyle} title="Edit">✎</button>
          <button onClick={handleDelete} style={{...iconBtnStyle,color:"#e24b4a"}} title="Delete">✕</button>
        </div>
      </div>

      {/* Expanded panel */}
      {expanded && hasExtras && (
        <div style={{padding:"0 16px 14px 50px",borderTop:"1px solid #f8f5f2"}}>
          {task.image && (
            <img
              src={`${API.replace("/api","")}${task.image}`}
              alt="attachment"
              style={{maxHeight:180,maxWidth:"100%",borderRadius:8,objectFit:"cover",marginBottom:task.notes?10:0}}
            />
          )}
          {task.notes && (
            <p style={{fontSize:14,color:"#666",lineHeight:1.7,whiteSpace:"pre-wrap"}}>{task.notes}</p>
          )}
        </div>
      )}
    </div>
  );
}

// ── Main App ───────────────────────────────────────────────────────────────
export default function App() {
  const [tasks, setTasks]           = useState([]);
  const [filter, setFilter]         = useState("all");
  const [sortBy, setSortBy]         = useState("date");
  const [loading, setLoading]       = useState(true);
  const [apiStatus, setApiStatus]   = useState("checking");
  const [showModal, setShowModal]   = useState(false);
  const [editTask, setEditTask]     = useState(null);
  const [search, setSearch]         = useState("");

  // Check API health
  useEffect(()=>{
    fetch(`${API}/health`)
      .then(r=>r.ok?r.json():Promise.reject())
      .then(()=>setApiStatus("online"))
      .catch(()=>setApiStatus("offline"));
  },[]);

  // Load tasks
  const loadTasks = async () => {
    try {
      const res = await fetch(`${API}/tasks`);
      const data = await res.json();
      setTasks(data);
    } catch {/* offline mode */}
    setLoading(false);
  };

  useEffect(()=>{ loadTasks(); },[]);

  const handleToggle = async (id) => {
    try {
      const res = await fetch(`${API}/tasks/${id}/toggle`,{method:"PATCH"});
      const updated = await res.json();
      setTasks(ts=>ts.map(t=>t.id===id?updated:t));
    } catch {}
  };

  const handleSaved = (saved, isEdit) => {
    setTasks(ts=> isEdit
      ? ts.map(t=>t.id===saved.id?saved:t)
      : [saved,...ts]
    );
  };

  const handleDelete = (id) => setTasks(ts=>ts.filter(t=>t.id!==id));

  const handleClearCompleted = async () => {
    if (!tasks.some(t=>t.completed)) return;
    if (!confirm("Clear all completed tasks?")) return;
    await fetch(`${API}/tasks/completed/all`,{method:"DELETE"});
    setTasks(ts=>ts.filter(t=>!t.completed));
  };

  // Filter + search + sort
  const visible = tasks
    .filter(t=> filter==="all"?true: filter==="completed"?t.completed:!t.completed)
    .filter(t=> !search || t.title.toLowerCase().includes(search.toLowerCase()) || t.notes?.toLowerCase().includes(search.toLowerCase()))
    .sort((a,b)=>{
      if(sortBy==="priority") return priorityOrder(a.priority)-priorityOrder(b.priority);
      if(sortBy==="az")       return a.title.localeCompare(b.title);
      return new Date(b.createdAt)-new Date(a.createdAt);
    });

  const counts = {
    all: tasks.length,
    pending: tasks.filter(t=>!t.completed).length,
    completed: tasks.filter(t=>t.completed).length,
  };

  return (
    <>
      {/* Import fonts */}
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Playfair+Display:wght@600&family=DM+Sans:wght@400;500&display=swap');
        * { box-sizing: border-box; }
        body { background: #f5f2ee; margin: 0; font-family: 'DM Sans', sans-serif; min-height: 100vh; }
      `}</style>

      <div style={{minHeight:"100vh",background:"#f5f2ee",padding:"2rem 1rem"}}>
        <div style={{maxWidth:680,margin:"0 auto"}}>

          {/* Title */}
          <div style={{textAlign:"center",marginBottom:"2rem"}}>
            <h1 style={{
              fontFamily:"'Playfair Display',serif",fontSize:36,
              fontWeight:600,color:"#1a1a1a",margin:0,letterSpacing:"-0.5px"
            }}>
              My Tasks
            </h1>
            <p style={{color:"#999",fontSize:14,marginTop:6}}>
              {counts.pending} remaining · {counts.completed} done
            </p>

            {/* API Status */}
            <div style={{
              display:"inline-flex",alignItems:"center",gap:6,marginTop:8,
              background:"#fff",border:"1px solid #f0ede8",borderRadius:20,
              padding:"4px 12px",fontSize:12
            }}>
              <span style={{
                width:7,height:7,borderRadius:"50%",display:"inline-block",
                background: apiStatus==="online"?"#639922": apiStatus==="offline"?"#e24b4a":"#ba7517"
              }}/>
              <span style={{color:"#888"}}>
                Backend {apiStatus==="checking"?"checking…":apiStatus}
                {apiStatus==="offline" && " · showing local data"}
              </span>
            </div>
          </div>

          {/* Toolbar */}
          <div style={{
            background:"#fff",borderRadius:14,border:"1px solid #f0ede8",
            padding:"14px 16px",marginBottom:12,
            display:"flex",gap:10,flexWrap:"wrap",alignItems:"center"
          }}>
            <input
              value={search} onChange={e=>setSearch(e.target.value)}
              placeholder="Search tasks…"
              style={{
                flex:1,minWidth:160,height:36,border:"1px solid #e8e4df",
                borderRadius:8,padding:"0 12px",fontSize:14,
                fontFamily:"'DM Sans',sans-serif",background:"#faf9f7",outline:"none"
              }}
            />
            <select value={sortBy} onChange={e=>setSortBy(e.target.value)} style={selectStyle}>
              <option value="date">Newest</option>
              <option value="priority">Priority</option>
              <option value="az">A → Z</option>
            </select>
            <button onClick={()=>{setEditTask(null);setShowModal(true)}} style={{
              background:"#1a1a1a",color:"#fff",border:"none",borderRadius:8,
              height:36,padding:"0 16px",fontSize:14,cursor:"pointer",
              fontFamily:"'DM Sans',sans-serif",fontWeight:500,whiteSpace:"nowrap"
            }}>
              + New Task
            </button>
          </div>

          {/* Filters */}
          <div style={{display:"flex",gap:6,marginBottom:16}}>
            {["all","pending","completed"].map(f=>(
              <button key={f} onClick={()=>setFilter(f)} style={{
                padding:"6px 16px",borderRadius:20,fontSize:13,cursor:"pointer",
                fontFamily:"'DM Sans',sans-serif",fontWeight: filter===f?500:400,
                border: filter===f?"1.5px solid #1a1a1a":"1px solid #e8e4df",
                background: filter===f?"#1a1a1a":"transparent",
                color: filter===f?"#fff":"#888"
              }}>
                {f.charAt(0).toUpperCase()+f.slice(1)} ({counts[f]})
              </button>
            ))}
            {counts.completed>0 && (
              <button onClick={handleClearCompleted} style={{
                marginLeft:"auto",padding:"6px 14px",borderRadius:20,fontSize:13,
                cursor:"pointer",border:"1px solid #f7c1c1",color:"#a32d2d",
                background:"#fcebeb",fontFamily:"'DM Sans',sans-serif"
              }}>
                Clear done
              </button>
            )}
          </div>

          {/* Tasks */}
          {loading ? (
            <div style={{textAlign:"center",padding:"3rem",color:"#bbb",fontSize:14}}>
              Loading tasks…
            </div>
          ) : visible.length === 0 ? (
            <div style={{
              textAlign:"center",padding:"3rem 1rem",background:"#fff",
              borderRadius:14,border:"1px solid #f0ede8"
            }}>
              <div style={{fontSize:32,marginBottom:8}}>📋</div>
              <div style={{fontSize:15,color:"#bbb"}}>
                {search ? "No tasks match your search" : filter==="completed" ? "No completed tasks yet" : "No tasks yet — create one!"}
              </div>
            </div>
          ) : visible.map(task=>(
            <TaskCard
              key={task.id}
              task={task}
              onToggle={handleToggle}
              onEdit={t=>{setEditTask(t);setShowModal(true)}}
              onDelete={handleDelete}
            />
          ))}
        </div>
      </div>

      {/* Modal */}
      {showModal && (
        <TaskModal
          task={editTask}
          onClose={()=>{setShowModal(false);setEditTask(null)}}
          onSaved={handleSaved}
        />
      )}
    </>
  );
}

// ── Shared styles ──────────────────────────────────────────────────────────
const labelStyle = {
  display:"block",fontSize:13,fontWeight:500,color:"#555",marginBottom:6
};
const inputStyle = {
  display:"block",width:"100%",padding:"10px 12px",borderRadius:8,
  border:"1px solid #e8e4df",fontSize:14,fontFamily:"'DM Sans',sans-serif",
  marginBottom:16,outline:"none",background:"#faf9f7",color:"#1a1a1a"
};
const iconBtnStyle = {
  background:"none",border:"none",cursor:"pointer",color:"#bbb",
  fontSize:15,padding:"2px 6px",borderRadius:6,transition:"color 0.15s",
  fontFamily:"'DM Sans',sans-serif"
};
const cancelBtnStyle = {
  padding:"9px 18px",borderRadius:8,border:"1px solid #e8e4df",
  background:"transparent",cursor:"pointer",fontSize:14,
  fontFamily:"'DM Sans',sans-serif",color:"#888"
};
const saveBtnStyle = {
  padding:"9px 20px",borderRadius:8,border:"none",
  background:"#1a1a1a",color:"#fff",cursor:"pointer",fontSize:14,
  fontFamily:"'DM Sans',sans-serif",fontWeight:500
};
const selectStyle = {
  height:36,border:"1px solid #e8e4df",borderRadius:8,padding:"0 10px",
  fontSize:14,fontFamily:"'DM Sans',sans-serif",background:"#faf9f7",
  color:"#555",outline:"none"
};
