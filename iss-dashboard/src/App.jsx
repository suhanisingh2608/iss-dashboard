import { useState, useEffect } from "react";
import { Toaster } from "react-hot-toast";
import Header from "./components/Header";
import ISSTracker from "./components/ISSTracker";
import NewsSection from "./components/NewsSection";
import ChartsSection from "./components/ChartsSection";
import Chatbot from "./components/Chatbot";
import "./App.css";

export default function App() {
  const [darkMode, setDarkMode] = useState(() => {
    return localStorage.getItem("darkMode") !== "false";
  });
  const [issData, setIssData] = useState(null);
  const [peopleData, setPeopleData] = useState(null);
  const [newsData, setNewsData] = useState({});
  const [speedHistory, setSpeedHistory] = useState([]);

  useEffect(() => {
    localStorage.setItem("darkMode", darkMode);
    document.body.className = darkMode ? "dark" : "light";
  }, [darkMode]);

  return (
    <div className={`app ${darkMode ? "dark" : "light"}`}>
      <Toaster position="top-right" />
      <Header darkMode={darkMode} setDarkMode={setDarkMode} />
      <main className="main-content">
        <ISSTracker issData={issData} setIssData={setIssData} peopleData={peopleData} setPeopleData={setPeopleData} speedHistory={speedHistory} setSpeedHistory={setSpeedHistory} />
        <NewsSection newsData={newsData} setNewsData={setNewsData} />
        <ChartsSection speedHistory={speedHistory} newsData={newsData} />
      </main>
      <Chatbot issData={issData} peopleData={peopleData} newsData={newsData} />
    </div>
  );
}