import { useState, useEffect } from "react";
import axios from "axios";
import "./App.css";

const API = "https://localhost:7053";

function App() {
  const [events, setEvents] = useState([]);
  const [emails, setEmails] = useState([]);
  const [suggestions, setSuggestions] = useState("");
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [newTask, setNewTask] = useState("");
  const [newEvent, setNewEvent] = useState({ 
    title: "", 
    description: "", 
    startTime: "", 
    endTime: "" 
});
const [eventMsg, setEventMsg] = useState("");
const addEvent = async () => {
    if (!newEvent.title.trim()) return;
    try {
        const res = await axios.post(
            `${API}/api/calendar/events`,
            {
                title: newEvent.title,
                description: newEvent.description,
                startTime: new Date(newEvent.startTime).toISOString(),
                endTime: new Date(newEvent.endTime).toISOString()
            },
            { withCredentials: true }
        );
        setEventMsg(res.data.message);
        setNewEvent({ title: "", description: "", startTime: "", endTime: "" });
        fetchData();
    } catch (err) {
        setEventMsg("Failed to add event");
    }
};

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    setError(null);
    try {
      const [eventsRes, emailsRes, suggestRes, tasksRes] = await Promise.all([
        axios.get(`${API}/api/calendar/events`, { withCredentials: true }),
        axios.get(`${API}/api/gmail/emails`, { withCredentials: true }),
        axios.get(`${API}/api/assistant/suggest`, { withCredentials: true }),
        axios.get(`${API}/api/tasks`, { withCredentials: true }),
      ]);
      setEvents(eventsRes.data);
      setEmails(emailsRes.data);
      setSuggestions(suggestRes.data.aiSuggestions);
      setTasks(tasksRes.data);
    } catch (err) {
      // ← THIS IS THE KEY FIX
      setError("login_required");
    } finally {
      setLoading(false);
    }
  };

  const addTask = async () => {
    if (!newTask.trim()) return;
    try {
      await axios.post(
        `${API}/api/tasks`,
        {
          title: newTask,
          description: "",
          dueDate: new Date().toISOString(),
          isCompleted: false,
        },
        { withCredentials: true }
      );
      setNewTask("");
      fetchData();
    } catch (err) {
      alert("Failed to add task — please login again");
    }
  };

  const completeTask = async (id) => {
    await axios.patch(
      `${API}/api/tasks/${id}/complete`,
      {},
      { withCredentials: true }
    );
    fetchData();
  };

  const deleteTask = async (id) => {
    await axios.delete(`${API}/api/tasks/${id}`, { withCredentials: true });
    fetchData();
  };

  if (loading) return (
    <div className="loading">
      <h2>⏳ Loading your Personal Assistant...</h2>
    </div>
  );

  if (error === "login_required") return (
    <div className="error">
      <h2>🔐 Please login to continue</h2>
      <p style={{color: "#94a3b8", marginBottom: "20px"}}>
        Sign in with Google to access your dashboard
      </p>
      <button
        onClick={() => window.location.href = `${API}/auth/login`}
        className="refresh-btn"
        style={{fontSize: "1.1rem", padding: "12px 24px"}}
      >
        Login with Google
      </button>
    </div>
  );

  if (error) return (
    <div className="error">
      <h2>⚠️ Something went wrong</h2>
      <p style={{color: "#94a3b8", marginBottom: "20px"}}>{error}</p>
      <button onClick={fetchData} className="refresh-btn">🔄 Try Again</button>
    </div>
  );

  return (
    <div className="app">
      <header className="header">
        <h1>🤖 Personal Assistant</h1>
        <button onClick={fetchData} className="refresh-btn">🔄 Refresh</button>
      </header>

      <div className="grid">

        {/* AI Suggestions */}
        <div className="card ai-card">
          <h2>🤖 AI Suggestions</h2>
          <div className="suggestions">
            {suggestions.split("\n").map((line, i) => (
              line.trim() && <p key={i}>{line}</p>
            ))}
          </div>
        </div>

        {/* Calendar Events */}
        <div className="card">
          <h2>📅 Upcoming Events</h2>
          {events.length === 0 ? (
            <p className="empty">No upcoming events</p>
          ) : (
            <ul>
              {events.map((event, i) => (
                <li key={i} className="list-item">{event}</li>
              ))}
            </ul>
          )}
        </div>

        {/* Recent Emails */}
        <div className="card">
          <h2>📧 Recent Emails</h2>
          {emails.length === 0 ? (
            <p className="empty">No recent emails</p>
          ) : (
            <ul>
              {emails.map((email, i) => (
                <li key={i} className="list-item">{email}</li>
              ))}
            </ul>
          )}
        </div>

        {/* Add Event Form */}
<div className="add-task" style={{flexDirection: "column", gap: "8px"}}>
    <input
        type="text"
        placeholder="Event title"
        value={newEvent.title}
        onChange={(e) => setNewEvent({...newEvent, title: e.target.value})}
    />
    <input
        type="text"
        placeholder="Description (optional)"
        value={newEvent.description}
        onChange={(e) => setNewEvent({...newEvent, description: e.target.value})}
    />
    <input
        type="datetime-local"
        value={newEvent.startTime}
        onChange={(e) => setNewEvent({...newEvent, startTime: e.target.value})}
    />
    <input
        type="datetime-local"
        value={newEvent.endTime}
        onChange={(e) => setNewEvent({...newEvent, endTime: e.target.value})}
    />
    <button onClick={addEvent} style={{background: "#7c3aed"}}>
        + Add Event
    </button>
    {eventMsg && <p style={{color: "#4ade80", fontSize: "0.85rem"}}>{eventMsg}</p>}
</div>

        {/* Tasks */}
        <div className="card">
          <h2>✅ My Tasks</h2>
          <div className="add-task">
            <input
              type="text"
              placeholder="Add a new task..."
              value={newTask}
              onChange={(e) => setNewTask(e.target.value)}
              onKeyPress={(e) => e.key === "Enter" && addTask()}
            />
            <button onClick={addTask}>Add</button>
          </div>
          <ul>
            {tasks.map((task) => (
              <li key={task.id} className={`task-item ${task.isCompleted ? "completed" : ""}`}>
                <span>{task.title}</span>
                <div className="task-actions">
                  {!task.isCompleted && (
                    <button onClick={() => completeTask(task.id)} className="complete-btn">✓</button>
                  )}
                  <button onClick={() => deleteTask(task.id)} className="delete-btn">🗑</button>
                </div>
              </li>
            ))}
          </ul>
        </div>

      </div>
    </div>
  );
}

export default App;