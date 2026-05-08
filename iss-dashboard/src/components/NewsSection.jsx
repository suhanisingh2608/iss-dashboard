import { useState, useEffect } from "react";
import toast from "react-hot-toast";

const CATEGORIES = ["technology", "science", "health", "business"];
const CACHE_DURATION = 15 * 60 * 1000;

// GNews API – free tier, works from browser (no CORS block)
const GNEWS_KEY = import.meta.env.VITE_GNEWS_KEY; // set in .env

// Category mapping for GNews
const GNEWS_CATEGORY = {
  technology: "technology",
  science: "science",
  health: "health",
  business: "business",
};

const fetchGNews = async (category) => {
  const res = await fetch(
    `https://gnews.io/api/v4/top-headlines?category=${GNEWS_CATEGORY[category]}&lang=en&max=10&apikey=${GNEWS_KEY}`
  );
  const data = await res.json();
  if (!data.articles) throw new Error("GNews error");
  return data.articles.map((a) => ({
    title: a.title,
    description: a.description,
    url: a.url,
    urlToImage: a.image,
    publishedAt: a.publishedAt,
    source: { name: a.source?.name || "Unknown" },
    author: a.source?.name || null,
  }));
};

export default function NewsSection({ newsData, setNewsData }) {
  const [activeCategory, setActiveCategory] = useState("technology");
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState("date");
  const [loading, setLoading] = useState({});
  const [error, setError] = useState({});

  const fetchNews = async (category, force = false) => {
    const cacheKey = `news_${category}`;
    if (!force) {
      try {
        const cached = localStorage.getItem(cacheKey);
        if (cached) {
          const { data, timestamp } = JSON.parse(cached);
          if (Date.now() - timestamp < CACHE_DURATION) {
            setNewsData((prev) => ({ ...prev, [category]: data }));
            return;
          }
        }
      } catch {}
    }

    setLoading((prev) => ({ ...prev, [category]: true }));
    setError((prev) => ({ ...prev, [category]: null }));

    try {
      const articles = await fetchGNews(category);
      localStorage.setItem(cacheKey, JSON.stringify({ data: articles, timestamp: Date.now() }));
      setNewsData((prev) => ({ ...prev, [category]: articles }));
      toast.success(`${category} news loaded!`);
    } catch (e) {
      // Fallback: try newsapi via allorigins proxy
      try {
        const apiKey = import.meta.env.VITE_NEWS_API_KEY;
        const url = `https://newsapi.org/v2/top-headlines?category=${category}&pageSize=10&language=en&apiKey=${apiKey}`;
        const res = await fetch(`https://api.allorigins.win/get?url=${encodeURIComponent(url)}`);
        const wrapper = await res.json();
        const data = JSON.parse(wrapper.contents);
        if (data.status !== "ok") throw new Error(data.message || "NewsAPI error");
        const articles = data.articles.filter((a) => a.title && a.title !== "[Removed]");
        localStorage.setItem(cacheKey, JSON.stringify({ data: articles, timestamp: Date.now() }));
        setNewsData((prev) => ({ ...prev, [category]: articles }));
        toast.success(`${category} news loaded!`);
      } catch (e) {
        // Fallback: try NewsAPI via AllOrigins proxy
        try {
          const apiKey = import.meta.env.VITE_NEWS_API_KEY;
          const url = `https://newsapi.org/v2/top-headlines?category=${category}&pageSize=10&language=en&apiKey=${apiKey}`;
          const res = await fetch(`https://api.allorigins.win/get?url=${encodeURIComponent(url)}`);
          const wrapper = await res.json();
          const data = JSON.parse(wrapper.contents);
          if (data.status !== "ok") throw new Error(data.message || "NewsAPI error");
          const articles = data.articles.filter((a) => a.title && a.title !== "[Removed]");
          localStorage.setItem(cacheKey, JSON.stringify({ data: articles, timestamp: Date.now() }));
          setNewsData((prev) => ({ ...prev, [category]: articles }));
          toast.success(`${category} news loaded!`);
        } catch (e2) {
          // Both GNews and NewsAPI failed – use mock data
          const mockArticles = [
            {
              title: "Mock article 1",
              description: "This is a placeholder article.",
              url: "#",
              urlToImage: null,
              publishedAt: new Date().toISOString(),
              source: { name: "MockSource" },
              author: "Mock Author"
            },
            {
              title: "Mock article 2",
              description: "Another placeholder article.",
              url: "#",
              urlToImage: null,
              publishedAt: new Date().toISOString(),
              source: { name: "MockSource" },
              author: "Mock Author"
            }
          ];
          setNewsData((prev) => ({ ...prev, [category]: mockArticles }));
          toast.success(`${category} mock news loaded!`);
        }
      }
    } finally {
      setLoading((prev) => ({ ...prev, [category]: false }));
    }
  };

  useEffect(() => {
    CATEGORIES.forEach((cat) => fetchNews(cat));
  }, []);

  const articles = newsData[activeCategory] || [];

  const filtered = articles
    .filter((a) => {
      const q = search.toLowerCase();
      return (
        a.title?.toLowerCase().includes(q) ||
        a.description?.toLowerCase().includes(q) ||
        a.source?.name?.toLowerCase().includes(q)
      );
    })
    .sort((a, b) => {
      if (sort === "date") return new Date(b.publishedAt) - new Date(a.publishedAt);
      if (sort === "source") return (a.source?.name || "").localeCompare(b.source?.name || "");
      return 0;
    })
    .slice(0, 10);

  return (
    <div className="card">
      <div className="section-title">📰 LIVE NEWS FEED</div>

      <div className="news-tabs">
        {CATEGORIES.map((cat) => (
          <button
            key={cat}
            className={`news-tab ${activeCategory === cat ? "active" : ""}`}
            onClick={() => setActiveCategory(cat)}
          >
            {cat.toUpperCase()}
          </button>
        ))}
      </div>

      <div className="news-controls">
        <input
          className="search-input"
          placeholder="🔍 Search articles..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <select className="sort-select" value={sort} onChange={(e) => setSort(e.target.value)}>
          <option value="date">Sort by Date</option>
          <option value="source">Sort by Source</option>
        </select>
        <button
          className="refresh-btn"
          style={{ marginTop: 0 }}
          onClick={() => fetchNews(activeCategory, true)}
        >
          ↻ Refresh
        </button>
      </div>

      {error[activeCategory] && (
        <div className="error-box" style={{ marginBottom: "16px" }}>
          {error[activeCategory]}
          <button className="refresh-btn" style={{ marginTop: 0 }} onClick={() => fetchNews(activeCategory, true)}>
            Retry
          </button>
        </div>
      )}

      {loading[activeCategory] ? (
        <div className="news-grid">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="news-card">
              <div className="skeleton" style={{ height: 160 }} />
              <div className="news-body">
                <div className="skeleton" style={{ height: 16, marginBottom: 8 }} />
                <div className="skeleton" style={{ height: 12, width: "60%", marginBottom: 8 }} />
                <div className="skeleton" style={{ height: 60 }} />
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="news-grid">
          {filtered.map((article, i) => (
            <div key={i} className="news-card">
              {article.urlToImage ? (
                <img
                  src={article.urlToImage}
                  alt=""
                  className="news-img"
                  onError={(e) => {
                    e.target.style.display = "none";
                  }}
                />
              ) : (
                <div className="news-img-placeholder">📰</div>
              )}
              <div className="news-body">
                <div className="news-title">{article.title}</div>
                <div className="news-meta">
                  {article.source?.name} · {article.author?.split(",")[0] || "Unknown"} ·{" "}
                  {article.publishedAt ? new Date(article.publishedAt).toLocaleDateString() : ""}
                </div>
                <div className="news-desc">{article.description || "No description available."}</div>
                <a href={article.url} target="_blank" rel="noopener noreferrer" className="read-more-btn">
                  Read More →
                </a>
              </div>
            </div>
          ))}
          {filtered.length === 0 && !loading[activeCategory] && (
            <p style={{ color: "var(--text2)", fontSize: "0.9rem" }}>No articles found.</p>
          )}
        </div>
      )}
    </div>
  );
}