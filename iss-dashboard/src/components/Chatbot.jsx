import { useState, useRef, useEffect } from "react";
import toast from "react-hot-toast";

const STORAGE_KEY = "iss_chat_history";

export default function Chatbot({ issData, peopleData, newsData }) {
    const [open, setOpen] = useState(false);
    const [messages, setMessages] = useState(() => {
        try {
            return JSON.parse(localStorage.getItem(STORAGE_KEY)) || [
                { role: "bot", text: "Hi! Ask me about ISS location, speed, or latest news!" },
            ];
        } catch { return [{ role: "bot", text: "Hi! Ask me about ISS or news!" }]; }
    });
    const [input, setInput] = useState("");
    const [typing, setTyping] = useState(false);
    const bottomRef = useRef(null);

    useEffect(() => {
        bottomRef.current?.scrollIntoView({ behavior: "smooth" });
        localStorage.setItem(STORAGE_KEY, JSON.stringify(messages.slice(-30)));
    }, [messages]);

    const buildContext = () => {
        const newsItems = Object.entries(newsData)
            .map(([cat, articles]) => {
                const tops = (articles || []).slice(0, 3).map((a) => `- ${a.title}`).join("\n");
                return `${cat.toUpperCase()} NEWS:\n${tops}`;
            }).join("\n\n");

        return `You are a dashboard assistant. Answer ONLY using the data below. If not in data, say "I don't have that info."

ISS DATA:
- Latitude: ${issData?.lat || "loading"}°
- Longitude: ${issData?.lon || "loading"}°
- Speed: ${issData?.speed || "loading"} km/h
- Altitude: ${issData?.altitude || "loading"} km
- Location: ${issData?.location || "loading"}
- Positions tracked: ${issData?.count || 0}

PEOPLE IN SPACE: ${peopleData?.number || "Unknown"}
${(peopleData?.people || []).map((p) => `- ${p.name}`).join("\n")}

${newsItems}`;
    };

    const localReply = (q) => {
        const lower = q.toLowerCase();
        if (lower.includes("location") || lower.includes("where"))
            return `The ISS is currently over ${issData?.location} at ${issData?.lat}°, ${issData?.lon}°.`;
        if (lower.includes("speed"))
            return `The ISS is traveling at ${issData?.speed} km/h.`;
        if (lower.includes("altitude"))
            return `The ISS altitude is ${issData?.altitude} km.`;
        if (lower.includes("people") || lower.includes("astronaut") || lower.includes("crew"))
            return `There are ${peopleData?.number} people in space: ${peopleData?.people?.map((p) => p.name).join(", ")}.`;
        if (lower.includes("news")) {
            const cat = Object.keys(newsData)[0];
            const tops = (newsData[cat] || []).slice(0, 3).map((a) => `• ${a.title}`).join("\n");
            return `Latest ${cat} news:\n${tops}`;
        }
        return "I can only answer about ISS location, speed, altitude, people in space, and news shown on this dashboard.";
    };

    const sendMessage = async () => {
        if (!input.trim()) return;
        const userMsg = input.trim();
        setInput("");
        setMessages((prev) => [...prev, { role: "user", text: userMsg }]);
        setTyping(true);

        try {
            const token = import.meta.env.VITE_AI_TOKEN;
            const res = await fetch(
                "https://api-inference.huggingface.co/models/mistralai/Mistral-7B-Instruct-v0.2",
                {
                    method: "POST",
                    headers: {
                        Authorization: `Bearer ${token}`,
                        "Content-Type": "application/json",
                    },
                    body: JSON.stringify({
                        inputs: `<s>[INST] ${buildContext()}\n\nUser: ${userMsg} [/INST]`,
                        parameters: { max_new_tokens: 250, temperature: 0.3, return_full_text: false },
                    }),
                }
            );
            const data = await res.json();
            const reply = data[0]?.generated_text?.replace(/\[\/INST\]/g, "").trim() || localReply(userMsg);
            setMessages((prev) => [...prev, { role: "bot", text: reply }]);
        } catch {
            setMessages((prev) => [...prev, { role: "bot", text: localReply(userMsg) }]);
        } finally {
            setTyping(false);
        }
    };

    const clearChat = () => {
        setMessages([{ role: "bot", text: "Chat cleared! Ask me anything." }]);
        localStorage.removeItem(STORAGE_KEY);
        toast.success("Chat cleared!");
    };

    return (
        <>
            <button className="chat-fab" onClick={() => setOpen(!open)}>
                {open ? "✕" : "💬"}
            </button>

            {open && (
                <div className="chat-window">
                    <div className="chat-header">
                        <span>🤖 ISS ASSISTANT</span>
                        <div className="chat-header-btns">
                            <button onClick={clearChat}>Clear</button>
                            <button onClick={() => setOpen(false)}>✕</button>
                        </div>
                    </div>

                    <div className="chat-messages">
                        {messages.map((msg, i) => (
                            <div key={i} className={`chat-msg ${msg.role}`}>
                                {msg.text}
                            </div>
                        ))}
                        {typing && (
                            <div className="typing-indicator">
                                <div className="typing-dot" />
                                <div className="typing-dot" />
                                <div className="typing-dot" />
                            </div>
                        )}
                        <div ref={bottomRef} />
                    </div>

                    <div className="chat-input-area">
                        <textarea
                            className="chat-input"
                            rows={1}
                            placeholder="Ask about ISS or news..."
                            value={input}
                            onChange={(e) => setInput(e.target.value)}
                            onKeyDown={(e) => {
                                if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); sendMessage(); }
                            }}
                        />
                        <button className="send-btn" onClick={sendMessage}>➤</button>
                    </div>
                </div>
            )}
        </>
    );
}