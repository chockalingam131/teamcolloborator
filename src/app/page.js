"use client";

import { useState, useEffect, useCallback } from "react";
import useSWR, { mutate } from "swr";

const fetcher = (url) => fetch(url).then((res) => res.json());

export default function Home() {
  const [email, setEmail] = useState("");
  const [userEmail, setUserEmail] = useState(null);
  const [activeTab, setActiveTab] = useState("tasks");

  // Tasks and Notices state
  const [title, setTitle] = useState("");
  const [assignTo, setAssignTo] = useState("");
  const [addingTask, setAddingTask] = useState(false);
  const [expandedTask, setExpandedTask] = useState(null);
  const [commentInputs, setCommentInputs] = useState({});
  const [postingComment, setPostingComment] = useState({});

  // Notice board state
  const [noticeTitle, setNoticeTitle] = useState("");
  const [noticeMessage, setNoticeMessage] = useState("");
  const [postingNotice, setPostingNotice] = useState(false);

  // ── SWR Data Fetching ──────────────────────────────────────────────────────
  const { data: tasksData, isLoading: loadingTasks } = useSWR(
    userEmail ? "/api/tasks" : null,
    fetcher,
    { refreshInterval: 5000 }
  );

  const { data: noticesData, isLoading: loadingNotices } = useSWR(
    userEmail ? "/api/notices" : null,
    fetcher,
    { refreshInterval: 5000 }
  );

  const tasks = tasksData?.tasks || [];
  const notices = noticesData?.notices || [];

  // ── Session ────────────────────────────────────────────────────────────────
  useEffect(() => {
    const saved = localStorage.getItem("tc_user");
    if (saved) setUserEmail(saved);
  }, []);

  const handleSignIn = (e) => {
    e.preventDefault();
    if (!email.trim()) return;
    localStorage.setItem("tc_user", email.trim());
    setUserEmail(email.trim());
    setEmail("");
  };

  const handleSignOut = () => {
    localStorage.removeItem("tc_user");
    setUserEmail(null);
  };

  // ── Actions ───────────────────────────────────────────────────────────────
  const addTask = async (e) => {
    e.preventDefault();
    if (!title.trim()) return;
    setAddingTask(true);
    try {
      const res = await fetch("/api/tasks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: title.trim(),
          assignee: userEmail,
          assignedTo: assignTo.trim() || userEmail,
        }),
      });
      const data = await res.json();
      if (data.success) {
        setTitle("");
        setAssignTo("");
        mutate("/api/tasks");
      } else {
        alert("Failed to save task: " + (data.error || "Unknown error"));
      }
    } catch (e) {
      alert("Network error. Please try again.");
    } finally {
      setAddingTask(false);
    }
  };

  const updateStatus = async (id, newStatus) => {
    // Optimistic update
    mutate(
      "/api/tasks",
      {
        tasks: tasks.map((t) => (t.id === id ? { ...t, status: newStatus } : t)),
      },
      false
    );
    try {
      await fetch(`/api/tasks/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus }),
      });
      mutate("/api/tasks");
    } catch (e) {
      console.error("update status error:", e);
      mutate("/api/tasks");
    }
  };

  // ── Comments ───────────────────────────────────────────────────────────────
  const { data: commentsData } = useSWR(
    expandedTask ? `/api/tasks/${expandedTask}/comments` : null,
    fetcher,
    { refreshInterval: 5000 }
  );

  const currentComments = commentsData?.comments || [];

  const postComment = async (taskId) => {
    const text = (commentInputs[taskId] || "").trim();
    if (!text) return;
    setPostingComment((p) => ({ ...p, [taskId]: true }));
    try {
      const res = await fetch(`/api/tasks/${taskId}/comments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text, author: userEmail }),
      });
      const data = await res.json();
      if (data.success) {
        setCommentInputs((p) => ({ ...p, [taskId]: "" }));
        mutate(`/api/tasks/${taskId}/comments`);
      }
    } catch (e) {
      console.error("post comment error:", e);
    } finally {
      setPostingComment((p) => ({ ...p, [taskId]: false }));
    }
  };

  // ── Notices ────────────────────────────────────────────────────────────────
  const postNotice = async (e) => {
    e.preventDefault();
    if (!noticeTitle.trim() || !noticeMessage.trim()) return;
    setPostingNotice(true);
    try {
      const res = await fetch("/api/notices", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: noticeTitle.trim(),
          message: noticeMessage.trim(),
          author: userEmail,
        }),
      });
      const data = await res.json();
      if (data.success) {
        setNoticeTitle("");
        setNoticeMessage("");
        mutate("/api/notices");
      } else {
        alert("Failed to post notice: " + (data.error || "Unknown error"));
      }
    } catch (e) {
      alert("Network error. Please try again.");
    } finally {
      setPostingNotice(false);
    }
  };

  const statusColor = (s) =>
    s === "Active" ? "var(--warning)" : s === "Done" ? "var(--success)" : "var(--text-muted)";

  // ── Render ─────────────────────────────────────────────────────────────────
  return (
    <main className="container" role="main">
      {/* Header */}
      <header className="glass-panel" role="banner">
        <div className="header-row">
          <div>
            <h1 className="logo">🤝 Team Collaborator</h1>
            <p className="tagline">Real-time team coordination</p>
          </div>
          {userEmail && (
            <div className="user-info">
              <span className="user-badge" aria-label={`Logged in as ${userEmail}`}>{userEmail}</span>
              <button onClick={handleSignOut} className="btn-danger" id="sign-out-btn" aria-label="Sign out">Sign Out</button>
            </div>
          )}
        </div>
      </header>

      {/* Sign In */}
      {!userEmail ? (
        <section className="glass-panel auth-section" aria-labelledby="auth-title">
          <div className="auth-icon" aria-hidden="true">🤝</div>
          <h2 id="auth-title">Join your team</h2>
          <p className="auth-sub">Enter your email to access shared tasks and the notice board</p>
          <form onSubmit={handleSignIn} className="auth-form" aria-label="Sign in form">
            <input id="email-input" type="email" placeholder="you@example.com"
              value={email} onChange={(e) => setEmail(e.target.value)} required autoFocus
              aria-label="Email address" />
            <button type="submit" className="btn-primary" id="continue-btn" aria-label="Continue to app">Join →</button>
          </form>
        </section>
      ) : (
        <>
          {/* Tabs */}
          <nav className="tabs-bar" role="tablist" aria-label="Main navigation tabs">
            <button
              id="tab-tasks"
              role="tab"
              aria-selected={activeTab === "tasks"}
              aria-controls="panel-tasks"
              className={`tab-btn ${activeTab === "tasks" ? "active" : ""}`}
              onClick={() => setActiveTab("tasks")}
            >
              📋 Tasks
            </button>
            <button
              id="tab-board"
              role="tab"
              aria-selected={activeTab === "board"}
              aria-controls="panel-board"
              className={`tab-btn ${activeTab === "board" ? "active" : ""}`}
              onClick={() => setActiveTab("board")}
            >
              📌 Notice Board
            </button>
            <span className="live-badge" aria-label="Live connection active">🟢 Live</span>
          </nav>

          {/* ── TASKS TAB ── */}
          {activeTab === "tasks" && (
            <div id="panel-tasks" role="tabpanel" aria-labelledby="tab-tasks">
              <section className="glass-panel" aria-label="Add new task">
                <form onSubmit={addTask} className="add-task-form">
                  <input id="task-title-input" type="text" placeholder="Task title..."
                    value={title} onChange={(e) => setTitle(e.target.value)} required
                    aria-label="New task title" />
                  <input id="assign-to-input" type="email"
                    placeholder="Assign to (email, optional)"
                    value={assignTo} onChange={(e) => setAssignTo(e.target.value)}
                    aria-label="Assign to email" />
                  <button type="submit" className="btn-primary" id="add-task-btn" disabled={addingTask} aria-label="Add task">
                    {addingTask ? "…" : "+ Add"}
                  </button>
                </form>
              </section>

              <section className="glass-panel" aria-labelledby="tasks-title">
                <div className="section-header">
                  <h2 id="tasks-title" className="section-title">Team Tasks</h2>
                  <span className="task-count" aria-label={`${tasks.length} tasks total`}>{tasks.length} tasks</span>
                </div>

                {loadingTasks ? (
                  <div className="empty-state" role="status"><div className="spinner"></div><p>Loading...</p></div>
                ) : tasks.length === 0 ? (
                  <div className="empty-state"><p>🎉 No tasks yet. Add one above!</p></div>
                ) : (
                  <ul className="task-list" role="list">
                    {tasks.map((task) => (
                      <li key={task.id} className="task-item-wrapper">
                        <article className="task-item">
                          <div className="task-info">
                            <span className="task-name">{task.title}</span>
                            <div className="task-meta">
                              Created by <strong>{task.assignee}</strong>
                              {task.assignedTo && task.assignedTo !== task.assignee && (
                                <> &nbsp;→&nbsp; Assigned to <strong className="assigned-chip">{task.assignedTo}</strong></>
                              )}
                              &nbsp;·&nbsp;
                              <span style={{ color: statusColor(task.status), fontWeight: 600 }}>{task.status}</span>
                            </div>
                          </div>
                          <div className="task-actions">
                            <select id={`status-${task.id}`}
                              className={`status-select ${task.status}`}
                              value={task.status}
                              onChange={(e) => updateStatus(task.id, e.target.value)}
                              aria-label={`Change status for ${task.title}`}>
                              <option value="Todo">Todo</option>
                              <option value="Active">Active</option>
                              <option value="Done">Done</option>
                            </select>
                            <button className="comment-toggle"
                              onClick={() => setExpandedTask(expandedTask === task.id ? null : task.id)}
                              aria-expanded={expandedTask === task.id}
                              aria-controls={`comments-panel-${task.id}`}
                              id={`comments-btn-${task.id}`}>
                              💬 {expandedTask === task.id ? "Hide" : "Comments"}
                            </button>
                          </div>
                        </article>

                        {expandedTask === task.id && (
                          <div id={`comments-panel-${task.id}`} className="comment-panel" role="region" aria-label={`Comments for ${task.title}`}>
                            <div className="comment-list">
                              {currentComments.length === 0 ? (
                                <p className="no-comments">No comments yet. Be the first!</p>
                              ) : (
                                currentComments.map((c) => (
                                  <div key={c.id} className="comment-item">
                                    <span className="comment-author">{c.author}</span>
                                    <p className="comment-text">{c.text}</p>
                                    <span className="comment-time">{new Date(c.createdAt).toLocaleString()}</span>
                                  </div>
                                ))
                              )}
                            </div>
                            <div className="comment-form">
                              <input id={`comment-input-${task.id}`} type="text"
                                placeholder="Add a comment..."
                                value={commentInputs[task.id] || ""}
                                onChange={(e) => setCommentInputs((p) => ({ ...p, [task.id]: e.target.value }))}
                                onKeyDown={(e) => { if (e.key === "Enter") postComment(task.id); }}
                                aria-label="New comment text" />
                              <button className="btn-primary btn-sm"
                                onClick={() => postComment(task.id)}
                                disabled={postingComment[task.id]}
                                id={`comment-submit-${task.id}`}
                                aria-label="Post comment">
                                {postingComment[task.id] ? "…" : "Send"}
                              </button>
                            </div>
                          </div>
                        )}
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            </div>
          )}

          {/* ── NOTICE BOARD TAB ── */}
          {activeTab === "board" && (
            <div id="panel-board" role="tabpanel" aria-labelledby="tab-board">
              <section className="glass-panel" aria-labelledby="post-notice-title">
                <h2 id="post-notice-title" className="section-title" style={{ marginBottom: "16px" }}>📌 Post a Notice</h2>
                <form onSubmit={postNotice} className="notice-form" aria-label="Notice posting form">
                  <input id="notice-title-input" type="text" placeholder="Notice title..."
                    value={noticeTitle} onChange={(e) => setNoticeTitle(e.target.value)} required
                    aria-label="Notice title" />
                  <textarea id="notice-message-input" placeholder="Write your announcement..."
                    value={noticeMessage} onChange={(e) => setNoticeMessage(e.target.value)} required rows={3}
                    aria-label="Notice message" />
                  <button type="submit" className="btn-primary" id="post-notice-btn" disabled={postingNotice} aria-label="Publish notice">
                    {postingNotice ? "Posting…" : "📢 Publish to Board"}
                  </button>
                </form>
              </section>

              <section className="glass-panel" aria-labelledby="notices-title">
                <div className="section-header">
                  <h2 id="notices-title" className="section-title">All Announcements</h2>
                  <span className="task-count" aria-label={`${notices.length} notices total`}>{notices.length} posts</span>
                </div>

                {loadingNotices ? (
                  <div className="empty-state" role="status"><div className="spinner"></div><p>Loading...</p></div>
                ) : notices.length === 0 ? (
                  <div className="empty-state"><p>📭 No notices yet. Publish one above!</p></div>
                ) : (
                  <div className="notice-list">
                    {notices.map((n) => (
                      <article key={n.id} className="notice-card">
                        <header className="notice-header">
                          <span className="notice-title">{n.title}</span>
                          <span className="notice-author" aria-label={`Author: ${n.author}`}>{n.author}</span>
                        </header>
                        <p className="notice-message">{n.message}</p>
                        <footer className="notice-time">{new Date(n.createdAt).toLocaleString()}</footer>
                      </article>
                    ))}
                  </div>
                )}
              </section>
            </div>
          )}
        </>
      )}
    </main>
  );
}
