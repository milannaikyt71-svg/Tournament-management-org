import { useState, useEffect, useRef } from "react";

// ─── Constants ───────────────────────────────────────────────────────────────
const RANK_POINTS = { 1:12, 2:9, 3:8, 4:7, 5:6, 6:5, 7:4, 8:3, 9:2, 10:1, 11:0, 12:0 };
const DEFAULT_TEAMS = 12;

const INITIAL_SCORING = {
  eliminationPoints: 1,
  rankPoints: { ...RANK_POINTS }
};

// ─── Helpers ─────────────────────────────────────────────────────────────────
const calcPoints = (placement, kills, scoring) => {
  const rp = scoring.rankPoints[placement] ?? 0;
  return rp + kills * scoring.eliminationPoints;
};

const generateId = () => Math.random().toString(36).slice(2);

// ─── Storage ─────────────────────────────────────────────────────────────────
const save = (key, val) => localStorage.setItem(key, JSON.stringify(val));
const load = (key, fallback) => {
  try { return JSON.parse(localStorage.getItem(key)) ?? fallback; }
  catch { return fallback; }
};

// ─── Icons (inline SVG) ──────────────────────────────────────────────────────
const Icon = ({ name, size = 16 }) => {
  const icons = {
    trophy: <path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6" stroke="currentColor" strokeWidth="2" fill="none" strokeLinecap="round"/>,
    plus: <><line x1="12" y1="5" x2="12" y2="19" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/><line x1="5" y1="12" x2="19" y2="12" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/></>,
    sword: <><line x1="4" y1="20" x2="20" y2="4" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/><path d="M14 4h6v6" stroke="currentColor" strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round"/><path d="M4 12l4 4" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/></>,
    history: <><circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="2" fill="none"/><polyline points="12 7 12 12 15 15" stroke="currentColor" strokeWidth="2" fill="none" strokeLinecap="round"/></>,
    settings: <><circle cx="12" cy="12" r="3" stroke="currentColor" strokeWidth="2" fill="none"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" stroke="currentColor" strokeWidth="2" fill="none"/></>,
    download: <><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" stroke="currentColor" strokeWidth="2" fill="none" strokeLinecap="round"/><polyline points="7 10 12 15 17 10" stroke="currentColor" strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round"/><line x1="12" y1="15" x2="12" y2="3" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/></>,
    star: <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" stroke="currentColor" strokeWidth="2" fill="none"/>,
    x: <><line x1="18" y1="6" x2="6" y2="18" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/><line x1="6" y1="6" x2="18" y2="18" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/></>,
    search: <><circle cx="11" cy="11" r="8" stroke="currentColor" strokeWidth="2" fill="none"/><line x1="21" y1="21" x2="16.65" y2="16.65" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/></>,
    crown: <><path d="M2 20h20" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/><path d="M2 16l5-8 5 6 5-6 5 8" stroke="currentColor" strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round"/></>,
  };
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" style={{display:"inline-block",verticalAlign:"middle"}}>
      {icons[name]}
    </svg>
  );
};

// ─── Main App ─────────────────────────────────────────────────────────────────
export default function App() {
  const [tab, setTab] = useState("setup");
  const [tournaments, setTournaments] = useState(() => load("ff_tournaments", []));
  const [activeTournament, setActiveTournament] = useState(null);
  const [scoring, setScoring] = useState(() => load("ff_scoring", INITIAL_SCORING));
  const [searchQuery, setSearchQuery] = useState("");
  const [historyFilter, setHistoryFilter] = useState({ name: "", team: "" });

  const saveTournaments = (t) => { setTournaments(t); save("ff_tournaments", t); };
  const saveScoring = (s) => { setScoring(s); save("ff_scoring", s); };

  const openTournament = (t) => { setActiveTournament(t); setTab("match"); };

  const updateActiveTournament = (updated) => {
    setActiveTournament(updated);
    const next = tournaments.map(t => t.id === updated.id ? updated : t);
    saveTournaments(next);
  };

  // CSS Variables / global styles
  useEffect(() => {
    document.body.style.margin = "0";
    document.body.style.fontFamily = "'Rajdhani', 'Barlow Condensed', sans-serif";
    document.body.style.background = "#050A0F";
    document.body.style.color = "#E8EEF4";
    document.body.style.minHeight = "100vh";
    // Load Google Fonts
    const link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = "https://fonts.googleapis.com/css2?family=Rajdhani:wght@400;500;600;700&family=Barlow+Condensed:wght@300;400;600;700;900&display=swap";
    document.head.appendChild(link);
    return () => document.head.removeChild(link);
  }, []);

  const navItems = [
    { id: "setup", label: "TOURNAMENTS", icon: "trophy" },
    { id: "match", label: "MATCH", icon: "sword" },
    { id: "history", label: "HISTORY", icon: "history" },
    { id: "settings", label: "SETTINGS", icon: "settings" },
  ];

  return (
    <div style={S.app}>
      {/* Header */}
      <header style={S.header}>
        <div style={S.headerInner}>
          <div style={S.logo}>
            <span style={S.logoAccent}>▶</span>
            <span style={S.logoText}>FREEFIRE</span>
            <span style={S.logoSub}>TOURNAMENT HUB</span>
          </div>
          <nav style={S.nav}>
            {navItems.map(item => (
              <button
                key={item.id}
                onClick={() => setTab(item.id)}
                style={{...S.navBtn, ...(tab === item.id ? S.navBtnActive : {})}}
              >
                <Icon name={item.icon} size={14}/> {item.label}
              </button>
            ))}
          </nav>
        </div>
      </header>

      {/* Content */}
      <main style={S.main}>
        {tab === "setup" && (
          <TournamentsTab
            tournaments={tournaments}
            saveTournaments={saveTournaments}
            openTournament={openTournament}
            scoring={scoring}
          />
        )}
        {tab === "match" && (
          <MatchTab
            activeTournament={activeTournament}
            setActiveTournament={updateActiveTournament}
            scoring={scoring}
            tournaments={tournaments}
            openTournament={openTournament}
          />
        )}
        {tab === "history" && (
          <HistoryTab tournaments={tournaments} scoring={scoring} />
        )}
        {tab === "settings" && (
          <SettingsTab scoring={scoring} saveScoring={saveScoring} />
        )}
      </main>
    </div>
  );
}

// ─── Tournaments Tab ──────────────────────────────────────────────────────────
function TournamentsTab({ tournaments, saveTournaments, openTournament, scoring }) {
  const [showForm, setShowForm] = useState(false);
  const [name, setName] = useState("");
  const [teamCount, setTeamCount] = useState(DEFAULT_TEAMS);
  const [teams, setTeams] = useState(Array(DEFAULT_TEAMS).fill("").map((_,i) => `Team ${i+1}`));

  const handleTeamCountChange = (n) => {
    setTeamCount(n);
    setTeams(prev => {
      const arr = [...prev];
      while (arr.length < n) arr.push(`Team ${arr.length+1}`);
      return arr.slice(0, n);
    });
  };

  const createTournament = () => {
    if (!name.trim()) return;
    const t = {
      id: generateId(),
      name: name.trim(),
      date: new Date().toISOString(),
      teams: teams.slice(0, teamCount),
      matches: [],
    };
    saveTournaments([t, ...tournaments]);
    setShowForm(false);
    setName("");
    openTournament(t);
  };

  return (
    <div>
      <div style={S.pageHeader}>
        <h1 style={S.pageTitle}>TOURNAMENTS</h1>
        <button style={S.btnPrimary} onClick={() => setShowForm(!showForm)}>
          <Icon name="plus" size={14}/> NEW TOURNAMENT
        </button>
      </div>

      {showForm && (
        <div style={S.card}>
          <h2 style={S.cardTitle}>CREATE TOURNAMENT</h2>
          <div style={S.formGrid}>
            <div style={S.formGroup}>
              <label style={S.label}>Tournament Name</label>
              <input
                style={S.input}
                placeholder="e.g. Squad Showdown #1"
                value={name}
                onChange={e => setName(e.target.value)}
              />
            </div>
            <div style={S.formGroup}>
              <label style={S.label}>Number of Teams: <span style={{color:"#FF6B2B"}}>{teamCount}</span></label>
              <input type="range" min={2} max={16} value={teamCount}
                onChange={e => handleTeamCountChange(Number(e.target.value))}
                style={{width:"100%",accentColor:"#FF6B2B"}}
              />
            </div>
          </div>
          <div style={S.teamGrid}>
            {Array(teamCount).fill(0).map((_,i) => (
              <div key={i} style={S.teamSlot}>
                <span style={S.slotNum}>{i+1}</span>
                <input
                  style={{...S.input, flex:1, fontSize:"13px"}}
                  value={teams[i] || ""}
                  placeholder={`Team ${i+1}`}
                  onChange={e => {
                    const arr = [...teams];
                    arr[i] = e.target.value;
                    setTeams(arr);
                  }}
                />
              </div>
            ))}
          </div>
          <div style={{display:"flex",gap:"10px",marginTop:"20px"}}>
            <button style={S.btnPrimary} onClick={createTournament}>CREATE & OPEN</button>
            <button style={S.btnSecondary} onClick={() => setShowForm(false)}>CANCEL</button>
          </div>
        </div>
      )}

      {tournaments.length === 0 && !showForm && (
        <div style={S.empty}>
          <div style={S.emptyIcon}>🏆</div>
          <p style={S.emptyText}>No tournaments yet. Create your first one!</p>
        </div>
      )}

      <div style={S.tournamentList}>
        {tournaments.map(t => (
          <TournamentCard key={t.id} tournament={t} scoring={scoring}
            onOpen={() => openTournament(t)}
            onDelete={() => saveTournaments(tournaments.filter(x => x.id !== t.id))}
          />
        ))}
      </div>
    </div>
  );
}

function TournamentCard({ tournament, scoring, onOpen, onDelete }) {
  const totalMatches = tournament.matches.length;
  const standings = getStandings(tournament, scoring);
  const leader = standings[0];

  return (
    <div style={S.tCard}>
      <div style={S.tCardHeader}>
        <div>
          <div style={S.tCardName}>{tournament.name}</div>
          <div style={S.tCardDate}>{new Date(tournament.date).toLocaleDateString()}</div>
        </div>
        <div style={{display:"flex",gap:"8px"}}>
          <button style={S.btnPrimary} onClick={onOpen}>MANAGE</button>
          <button style={{...S.btnSecondary, padding:"6px 10px", color:"#ff4444"}} onClick={onDelete}>
            <Icon name="x" size={14}/>
          </button>
        </div>
      </div>
      <div style={S.tCardStats}>
        <div style={S.tStat}>
          <span style={S.tStatNum}>{tournament.teams.length}</span>
          <span style={S.tStatLabel}>TEAMS</span>
        </div>
        <div style={S.tStat}>
          <span style={S.tStatNum}>{totalMatches}</span>
          <span style={S.tStatLabel}>MATCHES</span>
        </div>
        {leader && (
          <div style={S.tStat}>
            <span style={{...S.tStatNum, color:"#FFD700"}}>{leader.team}</span>
            <span style={S.tStatLabel}>LEADING</span>
          </div>
        )}
      </div>
    </div>
  );
}

// ─── Match Tab ────────────────────────────────────────────────────────────────
function MatchTab({ activeTournament, setActiveTournament, scoring, tournaments, openTournament }) {
  const [view, setView] = useState("entry"); // entry | results
  const [matchData, setMatchData] = useState([]);
  const [selectedMatch, setSelectedMatch] = useState(null);

  useEffect(() => {
    if (activeTournament) {
      setMatchData(activeTournament.teams.map((t, i) => ({
        team: t, placement: i + 1, kills: 0
      })));
    }
  }, [activeTournament?.id]);

  if (!activeTournament) {
    return (
      <div style={S.empty}>
        <div style={S.emptyIcon}>⚔️</div>
        <p style={S.emptyText}>Select a tournament to manage matches</p>
        <div style={{display:"flex",gap:"10px",flexWrap:"wrap",justifyContent:"center",marginTop:"16px"}}>
          {tournaments.slice(0,4).map(t => (
            <button key={t.id} style={S.btnSecondary} onClick={() => openTournament(t)}>
              {t.name}
            </button>
          ))}
        </div>
      </div>
    );
  }

  const addMatch = () => {
    const match = {
      id: generateId(),
      number: activeTournament.matches.length + 1,
      date: new Date().toISOString(),
      results: matchData.map(row => ({
        team: row.team,
        placement: Number(row.placement),
        kills: Number(row.kills),
        points: calcPoints(Number(row.placement), Number(row.kills), scoring)
      })).sort((a, b) => b.points - a.points)
    };
    const updated = { ...activeTournament, matches: [...activeTournament.matches, match] };
    setActiveTournament(updated);
    setSelectedMatch(match);
    setView("results");
    // Reset
    setMatchData(activeTournament.teams.map((t, i) => ({ team: t, placement: i+1, kills: 0 })));
  };

  const standings = getStandings(activeTournament, scoring);

  const matchMVP = selectedMatch
    ? [...selectedMatch.results].sort((a,b) => b.kills - a.kills)[0]
    : null;

  return (
    <div>
      <div style={S.pageHeader}>
        <div>
          <h1 style={S.pageTitle}>{activeTournament.name}</h1>
          <span style={S.badge}>{activeTournament.matches.length} MATCHES PLAYED</span>
        </div>
        <div style={{display:"flex",gap:"8px"}}>
          <button style={view==="entry"?S.btnPrimary:S.btnSecondary} onClick={()=>setView("entry")}>ENTER RESULTS</button>
          <button style={view==="standings"?S.btnPrimary:S.btnSecondary} onClick={()=>setView("standings")}>STANDINGS</button>
          {activeTournament.matches.length > 0 && (
            <button style={view==="history"?S.btnPrimary:S.btnSecondary} onClick={()=>setView("history")}>MATCH LOG</button>
          )}
        </div>
      </div>

      {view === "entry" && (
        <div style={S.card}>
          <h2 style={S.cardTitle}>MATCH {activeTournament.matches.length + 1} — RESULTS ENTRY</h2>
          <div style={S.resultsTable}>
            <div style={{...S.tableRow, ...S.tableHeader}}>
              <span>#</span>
              <span>TEAM</span>
              <span>PLACEMENT</span>
              <span>ELIMINATIONS</span>
              <span>POINTS PREVIEW</span>
            </div>
            {matchData.map((row, i) => (
              <div key={i} style={{...S.tableRow, borderBottom:"1px solid #111"}}>
                <span style={{color:"#666", fontSize:"12px"}}>{i+1}</span>
                <span style={{fontWeight:600}}>{row.team}</span>
                <select
                  style={{...S.input, padding:"4px 8px", fontSize:"13px"}}
                  value={row.placement}
                  onChange={e => {
                    const d = [...matchData];
                    d[i].placement = Number(e.target.value);
                    setMatchData(d);
                  }}
                >
                  {Array(activeTournament.teams.length).fill(0).map((_,p)=>(
                    <option key={p+1} value={p+1}>{p+1}</option>
                  ))}
                </select>
                <input
                  type="number" min={0} max={50}
                  style={{...S.input, padding:"4px 8px", fontSize:"13px", width:"70px"}}
                  value={row.kills}
                  onChange={e => {
                    const d = [...matchData];
                    d[i].kills = Number(e.target.value);
                    setMatchData(d);
                  }}
                />
                <span style={{color:"#FF6B2B", fontWeight:700, fontFamily:"monospace"}}>
                  {calcPoints(Number(row.placement), Number(row.kills), scoring)} PTS
                </span>
              </div>
            ))}
          </div>
          <button style={{...S.btnPrimary, marginTop:"16px", fontSize:"15px", padding:"12px 28px"}} onClick={addMatch}>
            ✓ SUBMIT MATCH RESULTS
          </button>
        </div>
      )}

      {view === "results" && selectedMatch && (
        <MatchResultView match={selectedMatch} mvp={matchMVP} />
      )}

      {view === "standings" && (
        <StandingsView standings={standings} />
      )}

      {view === "history" && (
        <div>
          <h2 style={S.cardTitle}>MATCH HISTORY</h2>
          <div style={{display:"flex",gap:"10px",flexWrap:"wrap"}}>
            {activeTournament.matches.map(m => (
              <button key={m.id} style={S.btnSecondary} onClick={() => {
                setSelectedMatch(m);
                setView("results");
              }}>
                MATCH {m.number}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function MatchResultView({ match, mvp }) {
  const top3kills = [...match.results].sort((a,b) => b.kills - a.kills).slice(0,3);
  return (
    <div>
      <div style={S.mvpBanner}>
        <div style={S.mvpLabel}>⭐ MATCH MVP ⭐</div>
        <div style={S.mvpName}>{mvp?.team}</div>
        <div style={S.mvpStats}>{mvp?.kills} ELIMINATIONS · {mvp?.points} PTS</div>
      </div>

      <div style={{display:"grid", gridTemplateColumns:"1fr 1fr", gap:"16px", marginBottom:"16px"}}>
        <div style={S.card}>
          <h3 style={{...S.cardTitle, marginBottom:"12px"}}>TOP ELIMINATORS</h3>
          {top3kills.map((r, i) => (
            <div key={i} style={{display:"flex",alignItems:"center",gap:"12px",padding:"8px 0",borderBottom:"1px solid #111"}}>
              <span style={{...S.rankBadge, background: i===0?"#FFD700":i===1?"#C0C0C0":"#CD7F32"}}>
                {i+1}
              </span>
              <span style={{flex:1,fontWeight:600}}>{r.team}</span>
              <span style={{color:"#FF6B2B",fontWeight:700}}>{r.kills} 💀</span>
            </div>
          ))}
        </div>
        <div style={S.card}>
          <h3 style={{...S.cardTitle, marginBottom:"12px"}}>MATCH STATS</h3>
          <div style={S.statGrid}>
            <div style={S.statBox}>
              <div style={S.statNum}>{match.results.reduce((s,r)=>s+r.kills,0)}</div>
              <div style={S.statLabel}>TOTAL KILLS</div>
            </div>
            <div style={S.statBox}>
              <div style={S.statNum}>{Math.max(...match.results.map(r=>r.points))}</div>
              <div style={S.statLabel}>HIGHEST SCORE</div>
            </div>
          </div>
        </div>
      </div>

      <div style={S.card}>
        <h3 style={S.cardTitle}>MATCH {match.number} LEADERBOARD</h3>
        <div style={S.resultsTable}>
          <div style={{...S.tableRow,...S.tableHeader}}>
            <span>RANK</span><span>TEAM</span><span>PLACEMENT</span><span>KILLS</span><span>PTS</span>
          </div>
          {match.results.map((r, i) => (
            <div key={i} style={{...S.tableRow, background:i<3?"rgba(255,107,43,0.04)":"transparent"}}>
              <span style={{...S.rankBadge, background:i===0?"#FFD700":i===1?"#C0C0C0":i===2?"#CD7F32":"#1a1a1a",
                color:i<3?"#000":"#fff"}}>{i+1}</span>
              <span style={{fontWeight:600, color:i===0?"#FFD700":"inherit"}}>{r.team}</span>
              <span style={{color:"#888"}}>#{r.placement}</span>
              <span>{r.kills} 💀</span>
              <span style={{fontWeight:700, color:"#FF6B2B", fontFamily:"monospace"}}>{r.points}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function StandingsView({ standings }) {
  return (
    <div style={S.card}>
      <h2 style={S.cardTitle}>OVERALL STANDINGS</h2>
      <div style={S.resultsTable}>
        <div style={{...S.tableRow,...S.tableHeader}}>
          <span>RANK</span><span>TEAM</span><span>KILLS</span><span>RANK PTS</span><span>TOTAL PTS</span>
        </div>
        {standings.map((s, i) => (
          <div key={i} style={{...S.tableRow, background:i===0?"rgba(255,215,0,0.06)":"transparent"}}>
            <span style={{...S.rankBadge, background:i===0?"#FFD700":i===1?"#C0C0C0":i===2?"#CD7F32":"#1a1a1a",
              color:i<3?"#000":"#fff"}}>{i+1}</span>
            <span style={{fontWeight:700,fontSize:"15px",color:i===0?"#FFD700":"inherit"}}>
              {i===0 && "👑 "}{s.team}
            </span>
            <span style={{color:"#FF6B2B"}}>{s.kills} 💀</span>
            <span>{s.rankPoints}</span>
            <span style={{fontWeight:700,fontFamily:"monospace",color:"#FF6B2B",fontSize:"16px"}}>{s.total}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── History Tab ──────────────────────────────────────────────────────────────
function HistoryTab({ tournaments, scoring }) {
  const [search, setSearch] = useState("");
  const [teamFilter, setTeamFilter] = useState("");
  const [expanded, setExpanded] = useState(null);

  const filtered = tournaments.filter(t => {
    const nameMatch = t.name.toLowerCase().includes(search.toLowerCase());
    const teamMatch = !teamFilter || t.teams.some(team => team.toLowerCase().includes(teamFilter.toLowerCase()));
    return nameMatch && teamMatch;
  });

  const exportCSV = (tournament) => {
    const standings = getStandings(tournament, scoring);
    const rows = [["Rank","Team","Total Kills","Rank Points","Total Points"]];
    standings.forEach((s,i) => rows.push([i+1, s.team, s.kills, s.rankPoints, s.total]));
    const csv = rows.map(r => r.join(",")).join("\n");
    const blob = new Blob([csv], {type:"text/csv"});
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `${tournament.name.replace(/\s+/g,"_")}_standings.csv`;
    a.click();
  };

  return (
    <div>
      <div style={S.pageHeader}>
        <h1 style={S.pageTitle}>TOURNAMENT HISTORY</h1>
        <span style={S.badge}>{tournaments.length} TOURNAMENTS</span>
      </div>

      <div style={{display:"flex",gap:"12px",marginBottom:"20px",flexWrap:"wrap"}}>
        <div style={{position:"relative",flex:1,minWidth:"200px"}}>
          <span style={{position:"absolute",left:"10px",top:"50%",transform:"translateY(-50%)",opacity:.5}}>
            <Icon name="search" size={14}/>
          </span>
          <input style={{...S.input,paddingLeft:"32px"}} placeholder="Search tournaments..."
            value={search} onChange={e => setSearch(e.target.value)} />
        </div>
        <input style={{...S.input,flex:1,minWidth:"160px"}} placeholder="Filter by team..."
          value={teamFilter} onChange={e => setTeamFilter(e.target.value)} />
      </div>

      {filtered.length === 0 && (
        <div style={S.empty}>
          <div style={S.emptyIcon}>🔍</div>
          <p style={S.emptyText}>No tournaments found</p>
        </div>
      )}

      {filtered.map(t => {
        const standings = getStandings(t, scoring);
        const isOpen = expanded === t.id;
        return (
          <div key={t.id} style={{...S.card, marginBottom:"16px"}}>
            <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",cursor:"pointer"}}
              onClick={() => setExpanded(isOpen ? null : t.id)}>
              <div>
                <div style={S.tCardName}>{t.name}</div>
                <div style={S.tCardDate}>{new Date(t.date).toLocaleDateString()} · {t.matches.length} matches · {t.teams.length} teams</div>
              </div>
              <div style={{display:"flex",gap:"8px",alignItems:"center"}}>
                <button style={S.btnSecondary} onClick={e => {e.stopPropagation(); exportCSV(t);}}>
                  <Icon name="download" size={13}/> CSV
                </button>
                <span style={{color:"#FF6B2B",fontSize:"20px"}}>{isOpen?"▲":"▼"}</span>
              </div>
            </div>

            {isOpen && standings.length > 0 && (
              <div style={{marginTop:"16px"}}>
                <div style={S.resultsTable}>
                  <div style={{...S.tableRow,...S.tableHeader}}>
                    <span>RANK</span><span>TEAM</span><span>KILLS</span><span>TOTAL PTS</span>
                  </div>
                  {standings.map((s, i) => (
                    <div key={i} style={S.tableRow}>
                      <span style={{...S.rankBadge, background:i===0?"#FFD700":i===1?"#C0C0C0":i===2?"#CD7F32":"#1a1a1a",
                        color:i<3?"#000":"#fff"}}>{i+1}</span>
                      <span style={{fontWeight:600,color:i===0?"#FFD700":"inherit"}}>{s.team}</span>
                      <span>{s.kills}</span>
                      <span style={{fontWeight:700,color:"#FF6B2B"}}>{s.total}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
            {isOpen && standings.length === 0 && (
              <p style={{color:"#555",marginTop:"12px",fontSize:"13px"}}>No match data yet.</p>
            )}
          </div>
        );
      })}
    </div>
  );
}

// ─── Settings Tab ─────────────────────────────────────────────────────────────
function SettingsTab({ scoring, saveScoring }) {
  const [local, setLocal] = useState(JSON.parse(JSON.stringify(scoring)));
  const [saved, setSaved] = useState(false);

  const handleSave = () => {
    saveScoring(local);
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  return (
    <div>
      <div style={S.pageHeader}>
        <h1 style={S.pageTitle}>SETTINGS</h1>
      </div>

      <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:"20px",flexWrap:"wrap"}}>
        <div style={S.card}>
          <h2 style={S.cardTitle}>ELIMINATION POINTS</h2>
          <p style={{color:"#666",fontSize:"13px",marginBottom:"12px"}}>Points awarded per kill</p>
          <input type="number" min={0} max={10} step={0.5}
            style={{...S.input, width:"100px", fontSize:"20px", textAlign:"center", fontWeight:700}}
            value={local.eliminationPoints}
            onChange={e => setLocal({...local, eliminationPoints: Number(e.target.value)})}
          />
        </div>

        <div style={S.card}>
          <h2 style={S.cardTitle}>RANK POINTS TABLE</h2>
          <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:"8px"}}>
            {Object.entries(local.rankPoints).map(([rank, pts]) => (
              <div key={rank} style={{display:"flex",alignItems:"center",gap:"8px"}}>
                <span style={{color:"#666",fontSize:"13px",width:"60px"}}>#{rank} Place</span>
                <input type="number" min={0}
                  style={{...S.input, width:"60px", padding:"4px 8px", textAlign:"center"}}
                  value={pts}
                  onChange={e => {
                    const rp = {...local.rankPoints, [rank]: Number(e.target.value)};
                    setLocal({...local, rankPoints: rp});
                  }}
                />
              </div>
            ))}
          </div>
        </div>
      </div>

      <button style={{...S.btnPrimary,marginTop:"20px",fontSize:"15px",padding:"12px 32px"}} onClick={handleSave}>
        {saved ? "✓ SAVED!" : "SAVE SETTINGS"}
      </button>
    </div>
  );
}

// ─── Helpers ─────────────────────────────────────────────────────────────────
function getStandings(tournament, scoring) {
  const acc = {};
  tournament.teams.forEach(t => { acc[t] = { team: t, total: 0, kills: 0, rankPoints: 0 }; });
  tournament.matches.forEach(match => {
    match.results.forEach(r => {
      if (!acc[r.team]) acc[r.team] = { team: r.team, total: 0, kills: 0, rankPoints: 0 };
      acc[r.team].total += r.points;
      acc[r.team].kills += r.kills;
      acc[r.team].rankPoints += (scoring.rankPoints[r.placement] ?? 0);
    });
  });
  return Object.values(acc).sort((a, b) => b.total - a.total);
}

// ─── Styles ───────────────────────────────────────────────────────────────────
const S = {
  app: { minHeight:"100vh", background:"#050A0F", color:"#E8EEF4" },
  header: { background:"rgba(0,0,0,0.85)", backdropFilter:"blur(10px)", borderBottom:"1px solid #FF6B2B33", position:"sticky", top:0, zIndex:100 },
  headerInner: { maxWidth:"1200px", margin:"0 auto", padding:"12px 20px", display:"flex", alignItems:"center", justifyContent:"space-between", gap:"20px", flexWrap:"wrap" },
  logo: { display:"flex", alignItems:"center", gap:"8px" },
  logoAccent: { color:"#FF6B2B", fontSize:"22px", fontWeight:900 },
  logoText: { fontFamily:"'Barlow Condensed',sans-serif", fontWeight:900, fontSize:"22px", letterSpacing:"3px", color:"#fff" },
  logoSub: { fontFamily:"'Rajdhani',sans-serif", fontSize:"11px", color:"#FF6B2B", letterSpacing:"4px", fontWeight:600 },
  nav: { display:"flex", gap:"4px", flexWrap:"wrap" },
  navBtn: { background:"transparent", border:"1px solid #1a1a1a", color:"#888", padding:"6px 14px", cursor:"pointer", fontSize:"12px", fontFamily:"'Barlow Condensed',sans-serif", fontWeight:700, letterSpacing:"1.5px", borderRadius:"2px", transition:"all 0.15s" },
  navBtnActive: { background:"#FF6B2B", border:"1px solid #FF6B2B", color:"#000" },
  main: { maxWidth:"1200px", margin:"0 auto", padding:"28px 20px" },
  pageHeader: { display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:"24px", flexWrap:"wrap", gap:"12px" },
  pageTitle: { fontFamily:"'Barlow Condensed',sans-serif", fontWeight:900, fontSize:"32px", letterSpacing:"3px", margin:0, color:"#fff" },
  badge: { background:"#FF6B2B22", color:"#FF6B2B", border:"1px solid #FF6B2B44", padding:"4px 12px", fontSize:"11px", fontWeight:700, letterSpacing:"2px", borderRadius:"2px" },
  card: { background:"#0D1318", border:"1px solid #1A2530", borderRadius:"4px", padding:"20px", marginBottom:"16px" },
  cardTitle: { fontFamily:"'Barlow Condensed',sans-serif", fontWeight:700, fontSize:"18px", letterSpacing:"2px", color:"#FF6B2B", margin:"0 0 16px 0" },
  formGrid: { display:"grid", gridTemplateColumns:"1fr 1fr", gap:"16px", marginBottom:"16px" },
  formGroup: { display:"flex", flexDirection:"column", gap:"6px" },
  label: { fontSize:"11px", fontWeight:700, letterSpacing:"2px", color:"#666" },
  input: { background:"#060B10", border:"1px solid #1A2530", borderRadius:"2px", color:"#E8EEF4", padding:"8px 12px", fontFamily:"'Rajdhani',sans-serif", fontSize:"14px", outline:"none", boxSizing:"border-box" },
  teamGrid: { display:"grid", gridTemplateColumns:"repeat(auto-fill,minmax(200px,1fr))", gap:"8px" },
  teamSlot: { display:"flex", alignItems:"center", gap:"8px" },
  slotNum: { color:"#FF6B2B", fontWeight:700, fontSize:"12px", width:"20px", flexShrink:0, fontFamily:"monospace" },
  btnPrimary: { background:"#FF6B2B", border:"1px solid #FF6B2B", color:"#000", padding:"8px 18px", cursor:"pointer", fontSize:"12px", fontFamily:"'Barlow Condensed',sans-serif", fontWeight:700, letterSpacing:"1.5px", borderRadius:"2px" },
  btnSecondary: { background:"transparent", border:"1px solid #1A2530", color:"#888", padding:"8px 18px", cursor:"pointer", fontSize:"12px", fontFamily:"'Barlow Condensed',sans-serif", fontWeight:700, letterSpacing:"1.5px", borderRadius:"2px" },
  tournamentList: { display:"flex", flexDirection:"column", gap:"12px" },
  tCard: { background:"#0D1318", border:"1px solid #1A2530", borderRadius:"4px", padding:"16px 20px" },
  tCardHeader: { display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:"12px", flexWrap:"wrap", gap:"10px" },
  tCardName: { fontFamily:"'Barlow Condensed',sans-serif", fontWeight:700, fontSize:"20px", letterSpacing:"1px" },
  tCardDate: { color:"#666", fontSize:"12px", marginTop:"2px" },
  tCardStats: { display:"flex", gap:"24px" },
  tStat: { display:"flex", flexDirection:"column" },
  tStatNum: { fontFamily:"'Barlow Condensed',sans-serif", fontWeight:700, fontSize:"22px", color:"#FF6B2B" },
  tStatLabel: { fontSize:"10px", color:"#555", letterSpacing:"1.5px" },
  empty: { textAlign:"center", padding:"60px 20px" },
  emptyIcon: { fontSize:"48px", marginBottom:"16px" },
  emptyText: { color:"#555", fontSize:"15px" },
  resultsTable: { width:"100%" },
  tableRow: { display:"grid", gridTemplateColumns:"50px 1fr 100px 100px 80px", gap:"12px", padding:"10px 8px", alignItems:"center" },
  tableHeader: { background:"#060B10", fontSize:"10px", letterSpacing:"2px", color:"#666", fontWeight:700, marginBottom:"4px" },
  rankBadge: { display:"inline-flex", alignItems:"center", justifyContent:"center", width:"28px", height:"28px", borderRadius:"2px", fontWeight:700, fontSize:"13px", fontFamily:"monospace" },
  mvpBanner: { background:"linear-gradient(135deg, #1A0F05, #2A1505)", border:"1px solid #FF6B2B55", borderRadius:"4px", padding:"24px", textAlign:"center", marginBottom:"20px" },
  mvpLabel: { fontSize:"12px", letterSpacing:"4px", color:"#FF6B2B", marginBottom:"8px", fontWeight:700 },
  mvpName: { fontFamily:"'Barlow Condensed',sans-serif", fontWeight:900, fontSize:"36px", color:"#FFD700", letterSpacing:"2px" },
  mvpStats: { color:"#FF6B2B", marginTop:"6px", fontSize:"14px", fontWeight:600, letterSpacing:"1px" },
  statGrid: { display:"grid", gridTemplateColumns:"1fr 1fr", gap:"12px" },
  statBox: { background:"#060B10", borderRadius:"4px", padding:"16px", textAlign:"center" },
  statNum: { fontFamily:"'Barlow Condensed',sans-serif", fontWeight:900, fontSize:"32px", color:"#FF6B2B" },
  statLabel: { fontSize:"10px", color:"#555", letterSpacing:"2px", marginTop:"4px" },
};
