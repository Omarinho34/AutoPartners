// Pages 1/2: Dashboard, Propositions, Proposition Detail, Profile

// ============================================================
// DASHBOARD
// ============================================================
const DashboardPage = ({ setRoute }) => {
  const totalRev = window.HISTORY.reduce((a, h) => a + h.soldPrice, 0);
  const totalMargin = window.HISTORY.reduce((a, h) => a + (h.soldPrice - h.boughtPrice - h.expenses), 0);
  const inFlight = window.PROJECTS.length;
  const avgDays = Math.round(window.HISTORY.reduce((a, h) => a + h.daysHeld, 0) / window.HISTORY.length);

  const marginByCar = window.HISTORY.map(h => ({
    label: h.title.split(" ").slice(0, 2).join(" "),
    value: h.soldPrice - h.boughtPrice - h.expenses,
  }));

  const donut = [
    { label: "Achat véhicules", value: window.HISTORY.reduce((a, h) => a + h.boughtPrice, 0), color: "oklch(0.74 0.13 150)" },
    { label: "Réparations / pièces", value: window.HISTORY.reduce((a, h) => a + h.expenses, 0), color: "oklch(0.62 0.11 150)" },
    { label: "Frais annexes (CT, mise en vente)", value: 380, color: "oklch(0.45 0.06 150)" },
  ];

  return (
    <>
      <Topbar
        crumbs={["Atelier", "Dashboard"]}
        actions={<button className="tb-btn tb-btn-primary"><Icon name="plus" size={14} /> Nouvelle proposition</button>}
      />
      <div className="content">
        <div className="content-wide">
          <div className="hstack" style={{ marginBottom: 8 }}>
            <div>
              <div className="h1">Bonjour Omar 👋</div>
              <div className="muted" style={{ marginTop: 4 }}>
                Voici ce qu'il se passe à l'atelier — semaine 19 · mai 2026
              </div>
            </div>
            <div className="grow" />
            <div className="badge plain mono muted">12 mai 2026 · 14:32</div>
          </div>

          {/* Stat cards */}
          <div className="grid grid-4" style={{ marginTop: 18 }}>
            <StatCard
              label="CA cumulé"
              value={window.fmt.eur(totalRev)}
              delta="+18.4 % vs trim. dern."
              positive
              sparkData={[3200, 4700, 5400, 3200, 5900, 5400]}
            />
            <StatCard
              label="Bénéfice net"
              value={window.fmt.eur(totalMargin)}
              delta="+ 23 % vs trim. dern."
              positive
              sparkData={[1280, 1190, 1480, 1690, 1790, 2300]}
              sub="4 affaires soldées"
            />
            <StatCard
              label="Affaires en cours"
              value={inFlight}
              sub="1 en vente · 1 prête · 1 en réparation"
              icon="car"
            />
            <StatCard
              label="Durée moyenne"
              value={`${avgDays} j`}
              sub="entre achat & revente"
              icon="clock"
            />
          </div>

          {/* Main row */}
          <div className="grid grid-dash" style={{ marginTop: 18 }}>
            <div className="card">
              <div className="card-head">
                <div>
                  <div className="card-title">Revenus & dépenses</div>
                  <div className="card-sub">6 derniers mois · EUR</div>
                </div>
                <div className="hstack" style={{ gap: 14, fontSize: 11.5 }}>
                  <span className="hstack" style={{ gap: 6 }}>
                    <span style={{ width: 10, height: 2, background: "var(--accent)", borderRadius: 2 }}></span>
                    <span className="muted">Revenus</span>
                  </span>
                  <span className="hstack" style={{ gap: 6 }}>
                    <span style={{ width: 10, height: 0, borderTop: "1.5px dashed var(--fg-4)" }}></span>
                    <span className="muted">Dépenses</span>
                  </span>
                </div>
              </div>
              <div className="chart-wrap" style={{ paddingTop: 14 }}>
                <LineAreaChart data={window.MONTHLY} height={220} />
              </div>
              <div className="kpi-row" style={{ borderTop: "1px solid var(--border-soft)" }}>
                <div className="kpi"><span className="kpi-lbl">Mois en cours</span><span className="kpi-val">0 €</span></div>
                <div className="kpi"><span className="kpi-lbl">Meilleur mois</span><span className="kpi-val">9 600 €</span></div>
                <div className="kpi"><span className="kpi-lbl">Marge moy.</span><span className="kpi-val">+ 41 %</span></div>
                <div className="kpi"><span className="kpi-lbl">Volume / mois</span><span className="kpi-val">1.2</span></div>
              </div>
            </div>

            <div className="card">
              <div className="card-head">
                <div className="card-title">Répartition des dépenses</div>
                <Badge tone="plain"><span className="mono">4 affaires</span></Badge>
              </div>
              <Donut data={donut} size={150} />
            </div>
          </div>

          {/* Second row */}
          <div className="grid grid-dash" style={{ marginTop: 18 }}>
            <div className="card">
              <div className="card-head">
                <div className="card-title">Bénéfice par véhicule revendu</div>
                <div className="hstack mono muted-2" style={{ fontSize: 11 }}>+ marge en €</div>
              </div>
              <div className="chart-wrap"><BarChart data={marginByCar} height={180} /></div>
            </div>

            <div className="card">
              <div className="card-head">
                <div className="card-title">Solde par associé</div>
                <div className="card-sub">cumulé</div>
              </div>
              <div style={{ padding: "4px 18px 18px" }}>
                {window.USERS.map(u => {
                  const inv = window.HISTORY.reduce((a, h) => a + (h.investments[u.id] || 0), 0);
                  const totalInvest = window.HISTORY.reduce((a, h) => a + Object.values(h.investments).reduce((b,c)=>b+c, 0), 0);
                  const ratio = inv / totalInvest;
                  const profit = window.HISTORY.reduce((a, h) => {
                    const tot = Object.values(h.investments).reduce((b,c)=>b+c, 0);
                    return a + ((h.investments[u.id] || 0) / tot) * (h.soldPrice - h.boughtPrice - h.expenses);
                  }, 0);
                  return (
                    <div key={u.id} className="vote-row">
                      <div className="vote-name">
                        <Avatar id={u.id} />
                        <span>{u.name}</span>
                      </div>
                      <div className="vote-bar-wrap">
                        <div className="vote-bar-fill" style={{ width: `${ratio * 100}%` }}></div>
                      </div>
                      <div className="vote-amt pos" style={{ color: "var(--pos)" }}>+ {window.fmt.eur(profit)}</div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Activity + projects glance */}
          <div className="grid grid-dash" style={{ marginTop: 18 }}>
            <div className="card">
              <div className="card-head">
                <div className="card-title">Affaires en cours</div>
                <button className="btn btn-sm btn-ghost" onClick={() => setRoute({ page: "projects" })}>
                  Tout voir <Icon name="chev_r" size={12} />
                </button>
              </div>
              <table className="table">
                <thead>
                  <tr>
                    <th>Véhicule</th>
                    <th>État</th>
                    <th>Associés</th>
                    <th className="right">Achat</th>
                    <th className="right">Marge proj.</th>
                  </tr>
                </thead>
                <tbody>
                  {window.PROJECTS.map(p => {
                    const t = window.projectTotals(p);
                    return (
                      <tr key={p.id} className="clickable" onClick={() => setRoute({ page: "projectDetail", id: p.id })}>
                        <td>
                          <div style={{ fontWeight: 500 }}>{p.title}</div>
                          <div className="muted mono" style={{ fontSize: 11 }}>{p.year} · {window.fmt.km(p.km)}</div>
                        </td>
                        <td><Badge tone={window.STATES[p.state].cls}>{window.STATES[p.state].label}</Badge></td>
                        <td><AvatarGroup ids={Object.keys(p.investments)} /></td>
                        <td className="right num">{window.fmt.eur(p.boughtPrice)}</td>
                        <td className="right num" style={{ color: t.projMargin > 0 ? "var(--pos)" : "var(--neg)" }}>
                          {t.projMargin >= 0 ? "+" : ""}{window.fmt.eur(t.projMargin)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="card">
              <div className="card-head">
                <div className="card-title">Activité récente</div>
                <button className="btn btn-sm btn-ghost"><Icon name="chev_r" size={12} /></button>
              </div>
              <div style={{ padding: "8px 18px 14px" }}>
                {window.ACTIVITY.map((a, i) => (
                  <div key={i} className="comment" style={{ padding: "10px 0" }}>
                    <Avatar id={a.who} size={28} />
                    <div className="comment-body">
                      <div className="comment-text">
                        <strong>{window.USER_BY_ID(a.who).name}</strong> <span className="muted">{a.what}</span>{" "}
                        <span style={{ fontWeight: 500 }}>{a.item}</span>
                      </div>
                      <div className="comment-time">{a.when}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
};

// Helper card for stats
const StatCard = ({ label, value, delta, positive, sub, sparkData, icon }) => (
  <div className="card stat-card">
    <div className="stat-lbl">
      {icon && <Icon name={icon} size={13} />}
      {label}
    </div>
    <div className="stat-val">{value}</div>
    <div className="hstack" style={{ marginTop: 6, justifyContent: "space-between" }}>
      {delta && (
        <div className={`stat-delta ${positive ? "pos" : "neg"}`}>
          <Icon name={positive ? "arrow_ur" : "arrow_dr"} size={11} stroke={2} />
          {delta}
        </div>
      )}
      {sub && !delta && <div className="muted" style={{ fontSize: 11.5 }}>{sub}</div>}
      {sparkData && <Spark data={sparkData} positive={positive} />}
    </div>
    {sub && delta && <div className="muted" style={{ fontSize: 11.5, marginTop: 4 }}>{sub}</div>}
  </div>
);

// ============================================================
// PROPOSITIONS LIST
// ============================================================
const PropositionsPage = ({ setRoute }) => {
  const [tab, setTab] = React.useState("vote");
  const all = window.PROPOSITIONS;
  const filtered = all.filter(p => tab === "all" ? true : p.status === tab);

  return (
    <>
      <Topbar crumbs={["Atelier", "Propositions"]}
        actions={<button className="tb-btn tb-btn-primary"><Icon name="plus" size={14} /> Nouvelle annonce</button>} />
      <div className="content">
        <div className="content-wide">
          <div className="hstack">
            <div>
              <div className="h1">Propositions</div>
              <div className="muted" style={{ marginTop: 4 }}>
                Annonces partagées par l'équipe — votez pour celles qui vous intéressent.
              </div>
            </div>
            <div className="grow" />
            <button className="btn"><Icon name="link" size={14} /> Coller URL Leboncoin</button>
            <button className="btn"><Icon name="filter" size={14} /> Filtres</button>
          </div>

          <div className="tabs" style={{ marginTop: 22 }}>
            <button className={`tab ${tab === "vote" ? "active" : ""}`} onClick={() => setTab("vote")}>
              À voter <span className="count">3</span>
            </button>
            <button className={`tab ${tab === "accepted" ? "active" : ""}`} onClick={() => setTab("accepted")}>
              Validées <span className="count">1</span>
            </button>
            <button className={`tab ${tab === "rejected" ? "active" : ""}`} onClick={() => setTab("rejected")}>
              Refusées <span className="count">8</span>
            </button>
            <button className={`tab ${tab === "all" ? "active" : ""}`} onClick={() => setTab("all")}>
              Toutes <span className="count">12</span>
            </button>
          </div>

          <div className="grid grid-3" style={{ gap: 16 }}>
            {filtered.map(p => <PropositionCard key={p.id} p={p} onOpen={() => setRoute({ page: "propositionDetail", id: p.id })} />)}
          </div>
        </div>
      </div>
    </>
  );
};

const PropositionCard = ({ p, onOpen }) => {
  const totalBudget = Object.values(p.votes).reduce((a, v) => a + v.amount, 0);
  const inCount = Object.values(p.votes).filter(v => v.in === true).length;
  const outCount = Object.values(p.votes).filter(v => v.in === false).length;
  const pendingCount = Object.values(p.votes).filter(v => v.in === null).length;
  return (
    <div className="veh" onClick={onOpen}>
      <VehPlaceholder label={`leboncoin · ${p.id}`} />
      <div className="veh-body">
        <div className="hstack" style={{ justifyContent: "space-between" }}>
          <div className="veh-title">{p.title}</div>
        </div>
        <div className="veh-meta">
          <span>{p.year}</span>
          <span>·</span>
          <span>{window.fmt.km(p.km)}</span>
          <span>·</span>
          <span>{p.location}</span>
        </div>
        <div className="hstack" style={{ marginTop: 8, justifyContent: "space-between" }}>
          <div>
            <div className="muted" style={{ fontSize: 10.5, textTransform: "uppercase", letterSpacing: ".06em" }}>Prix annonce</div>
            <div className="num-lg" style={{ fontSize: 18 }}>{window.fmt.eur(p.askPrice)}</div>
          </div>
          <div style={{ textAlign: "right" }}>
            <div className="muted" style={{ fontSize: 10.5, textTransform: "uppercase", letterSpacing: ".06em" }}>Budget réuni</div>
            <div className="num-lg" style={{ fontSize: 18, color: totalBudget >= p.askPrice ? "var(--pos)" : "var(--fg)" }}>
              {window.fmt.eur(totalBudget)}
            </div>
          </div>
        </div>
        <div className="prog" style={{ marginTop: 4 }}>
          <div className="prog-fill" style={{ width: Math.min(100, (totalBudget / p.askPrice) * 100) + "%" }}></div>
        </div>
      </div>
      <div className="veh-foot">
        <div className="hstack" style={{ gap: 8 }}>
          <AvatarGroup ids={Object.keys(p.votes).filter(k => p.votes[k].in === true)} />
          <span className="muted mono" style={{ fontSize: 11 }}>
            {inCount} pour · {outCount} contre · {pendingCount} attente
          </span>
        </div>
        <div className="hstack mono muted" style={{ fontSize: 11 }}>
          <Icon name="chat" size={12} />{p.comments}
        </div>
      </div>
    </div>
  );
};

// ============================================================
// PROPOSITION DETAIL
// ============================================================
const PropositionDetailPage = ({ id, setRoute }) => {
  const p = window.PROPOSITIONS.find(x => x.id === id) || window.PROPOSITIONS[0];
  const totalBudget = Object.values(p.votes).reduce((a, v) => a + v.amount, 0);
  return (
    <>
      <Topbar crumbs={["Atelier", "Propositions", p.title]}
        actions={
          <>
            <button className="tb-btn"><Icon name="x" size={13} /> Rejeter</button>
            <button className="tb-btn tb-btn-primary"><Icon name="check" size={13} /> Valider l'achat</button>
          </>
        } />
      <div className="content">
        <div className="content-wide">
          <button className="btn btn-ghost btn-sm" onClick={() => setRoute({ page: "propositions" })}>
            <Icon name="chev_l" size={12} /> Retour aux propositions
          </button>

          <div className="grid grid-dash" style={{ gridTemplateColumns: "1.6fr 1fr", marginTop: 14 }}>
            {/* LEFT */}
            <div className="vstack">
              <div className="card">
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", height: 320 }}>
                  <VehPlaceholder label="photo principale" />
                  <div style={{ display: "grid", gridTemplateRows: "1fr 1fr", gridTemplateColumns: "1fr 1fr", borderLeft: "1px solid var(--border)" }}>
                    {[1,2,3,4].map(i => <VehPlaceholder key={i} label={`photo ${i+1}`} />)}
                  </div>
                </div>
                <div style={{ padding: 20 }}>
                  <div className="hstack">
                    <div>
                      <div className="h1" style={{ fontSize: 20 }}>{p.title}</div>
                      <div className="muted" style={{ marginTop: 6 }}>{p.year} · {window.fmt.km(p.km)} · {p.location}</div>
                    </div>
                    <div className="grow" />
                    <Badge tone="info">{p.source}</Badge>
                  </div>
                  <div className="divider"></div>
                  <div className="grid grid-3">
                    <div>
                      <div className="tiny">Prix annoncé</div>
                      <div className="num-lg" style={{ marginTop: 4 }}>{window.fmt.eur(p.askPrice)}</div>
                    </div>
                    <div>
                      <div className="tiny">Année · KM</div>
                      <div className="num-lg" style={{ marginTop: 4 }}>{p.year} · {(p.km / 1000).toFixed(0)}k</div>
                    </div>
                    <div>
                      <div className="tiny">Posté par</div>
                      <div className="hstack" style={{ marginTop: 6 }}><Avatar id={p.postedBy} /> <span>{window.USER_BY_ID(p.postedBy).name}</span> <span className="muted mono" style={{ fontSize: 11 }}>{p.postedAt}</span></div>
                    </div>
                  </div>
                  <div className="divider"></div>
                  <div>
                    <div className="tiny" style={{ marginBottom: 8 }}>Notes / observations</div>
                    <div style={{ color: "var(--fg-2)", lineHeight: 1.6 }}>{p.notes}</div>
                  </div>
                </div>
              </div>

              <div className="card">
                <div className="card-head">
                  <div className="card-title">Discussion</div>
                  <span className="muted mono" style={{ fontSize: 11 }}>{p.comments} messages</span>
                </div>
                <div style={{ padding: "4px 18px 6px" }}>
                  <Comment who="ilyece" time="il y a 2h" text="Embrayage refait, ça c'est bon. Par contre l'aile droite m'a l'air enfoncée, j'irais voir avant." />
                  <Comment who="youssef" time="il y a 1h" text="Tu peux demander si c'est négociable à 2900 ? À ce prix-là je suis chaud." />
                  <Comment who="omar" time="il y a 35min" text="Ok je l'appelle ce soir. Si c'est OK pour 2900 on est large." />
                </div>
                <div style={{ padding: "12px 18px", borderTop: "1px solid var(--border-soft)", display: "flex", gap: 10 }}>
                  <Avatar id={window.ME} size={28} />
                  <div className="input" style={{ flex: 1, color: "var(--fg-3)" }}>Écrire un message…</div>
                  <button className="btn btn-primary btn-sm">Envoyer</button>
                </div>
              </div>
            </div>

            {/* RIGHT */}
            <div className="vstack">
              <div className="card">
                <div className="card-head">
                  <div>
                    <div className="card-title">Vote & budget</div>
                    <div className="card-sub">Combien chacun est prêt à mettre</div>
                  </div>
                </div>
                <div style={{ padding: "8px 18px" }}>
                  {window.USERS.map(u => {
                    const v = p.votes[u.id];
                    const ratio = totalBudget ? v.amount / totalBudget : 0;
                    return (
                      <div key={u.id} className="vote-row">
                        <div className="vote-name">
                          <Avatar id={u.id} />
                          <span>{u.name}</span>
                          {v.in === false && <Icon name="x" size={12} stroke={2} />}
                        </div>
                        {v.in === null
                          ? <div className="vote-bar-wrap" style={{ background: "transparent", border: "1px dashed var(--border-strong)" }}></div>
                          : <div className="vote-bar-wrap"><div className="vote-bar-fill" style={{ width: `${ratio * 100}%`, background: v.in ? "var(--accent)" : "var(--surface-hi)" }}></div></div>}
                        <div className="vote-amt">{v.in === null ? <span className="muted">en attente</span> : v.in === false ? <span className="muted">refus</span> : window.fmt.eur(v.amount)}</div>
                      </div>
                    );
                  })}
                </div>
                <div style={{ padding: "14px 18px", borderTop: "1px solid var(--border-soft)", background: "var(--bg-2)", borderBottomLeftRadius: "var(--r-3)", borderBottomRightRadius: "var(--r-3)" }}>
                  <div className="hstack">
                    <div>
                      <div className="tiny">Budget total réuni</div>
                      <div className="num-xl" style={{ marginTop: 4 }}>{window.fmt.eur(totalBudget)}</div>
                    </div>
                    <div className="grow" />
                    <div style={{ textAlign: "right" }}>
                      <div className="tiny">vs prix annonce</div>
                      <div className="num-lg" style={{ marginTop: 4, color: totalBudget >= p.askPrice ? "var(--pos)" : "var(--neg)" }}>
                        {totalBudget >= p.askPrice ? "+" : ""}{window.fmt.eur(totalBudget - p.askPrice)}
                      </div>
                    </div>
                  </div>
                  <div className="prog" style={{ marginTop: 12 }}>
                    <div className="prog-fill" style={{ width: Math.min(100, totalBudget / p.askPrice * 100) + "%" }}></div>
                  </div>
                </div>
              </div>

              <div className="card">
                <div className="card-head">
                  <div className="card-title">Ma proposition</div>
                </div>
                <div className="card-pad vstack">
                  <div className="hstack" style={{ gap: 8 }}>
                    <button className="btn" style={{ flex: 1 }}><Icon name="check" size={13} stroke={2} /> Je suis partant</button>
                    <button className="btn" style={{ flex: 1 }}><Icon name="x" size={13} stroke={2} /> Pas pour moi</button>
                  </div>
                  <div className="field">
                    <label className="field-lbl">Mon budget pour cette annonce</label>
                    <div className="input-suffix">
                      <input className="input mono" defaultValue="600" />
                      <span>€</span>
                    </div>
                  </div>
                  <div className="muted" style={{ fontSize: 11.5, lineHeight: 1.5 }}>
                    Ce montant détermine ta part dans l'investissement. Tu auras la même proportion sur les bénéfices au moment de la revente.
                  </div>
                </div>
              </div>

              <div className="card">
                <div className="card-head">
                  <div className="card-title">Simulation de rentabilité</div>
                </div>
                <table className="table" style={{ fontSize: 12 }}>
                  <tbody>
                    <tr><td>Prix d'achat visé</td><td className="right num">{window.fmt.eur(p.askPrice - 300)}</td></tr>
                    <tr><td>Réparations estimées</td><td className="right num">- 450 €</td></tr>
                    <tr><td>Frais annexes (CT, mise en vente)</td><td className="right num">- 80 €</td></tr>
                    <tr><td>Prix de revente estimé</td><td className="right num">{window.fmt.eur(p.askPrice + 1900)}</td></tr>
                    <tr style={{ background: "var(--bg-2)" }}>
                      <td style={{ fontWeight: 600 }}>Marge projetée</td>
                      <td className="right num" style={{ color: "var(--pos)", fontWeight: 600 }}>+ {window.fmt.eur(1670)}</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
};

const Comment = ({ who, time, text }) => (
  <div className="comment">
    <Avatar id={who} size={28} />
    <div className="comment-body">
      <div className="comment-head">
        <span className="comment-name">{window.USER_BY_ID(who).name}</span>
        <span className="comment-time">{time}</span>
      </div>
      <div className="comment-text">{text}</div>
    </div>
  </div>
);

// ============================================================
// PROFIL
// ============================================================
const ProfilePage = () => {
  const me = window.USER_BY_ID(window.ME);
  // Compute my totals
  const myInv = window.HISTORY.reduce((a, h) => a + (h.investments[me.id] || 0), 0);
  const myProfit = window.HISTORY.reduce((a, h) => {
    const tot = Object.values(h.investments).reduce((b,c)=>b+c, 0);
    return a + ((h.investments[me.id] || 0) / tot) * (h.soldPrice - h.boughtPrice - h.expenses);
  }, 0);
  const inFlight = window.PROJECTS.reduce((a, p) => a + (p.investments[me.id] || 0), 0);

  const myHistory = window.HISTORY.map(h => {
    const tot = Object.values(h.investments).reduce((b,c)=>b+c, 0);
    const ratio = (h.investments[me.id] || 0) / tot;
    const myShare = ratio * (h.soldPrice - h.boughtPrice - h.expenses);
    return { ...h, ratio, myShare };
  });

  return (
    <>
      <Topbar crumbs={["Personnel", "Mon profil"]}
        actions={<button className="tb-btn"><Icon name="settings" size={14} /> Paramètres</button>} />
      <div className="content">
        <div className="content-wide">
          <div className="card card-pad" style={{ display: "flex", gap: 24, alignItems: "center" }}>
            <Avatar id={me.id} size={64} />
            <div style={{ flex: 1 }}>
              <div className="h1">{me.name}</div>
              <div className="muted" style={{ marginTop: 4 }}>Associé · membre depuis janvier 2026</div>
            </div>
            <div style={{ textAlign: "right" }}>
              <div className="tiny">Solde net</div>
              <div className="num-xl" style={{ color: "var(--pos)", marginTop: 4 }}>+ {window.fmt.eur(myProfit)}</div>
              <div className="muted mono" style={{ fontSize: 11 }}>après 4 affaires</div>
            </div>
          </div>

          <div className="grid grid-4" style={{ marginTop: 18 }}>
            <StatCard label="Total investi (clôturé)" value={window.fmt.eur(myInv)} sub="capital récupéré" />
            <StatCard label="Bénéfices encaissés" value={"+ " + window.fmt.eur(myProfit)} sub="part personnelle" delta="+ 23 % vs trim. dern." positive sparkData={[260, 320, 410, 480, 520, 600]} />
            <StatCard label="Engagé actuellement" value={window.fmt.eur(inFlight)} sub="en cours dans 3 véhicules" />
            <StatCard label="Mon ratio moyen" value="32.4 %" sub="part dans les investissements" />
          </div>

          <div className="card" style={{ marginTop: 18 }}>
            <div className="card-head">
              <div className="card-title">Mes parts dans les affaires soldées</div>
            </div>
            <table className="table">
              <thead>
                <tr>
                  <th>Véhicule</th>
                  <th>Période</th>
                  <th className="right">Mon invest.</th>
                  <th>Ratio</th>
                  <th className="right">Ma part bénéf.</th>
                </tr>
              </thead>
              <tbody>
                {myHistory.map(h => (
                  <tr key={h.id}>
                    <td><div style={{ fontWeight: 500 }}>{h.title}</div><div className="muted mono" style={{ fontSize: 11 }}>{h.year}</div></td>
                    <td><div className="mono" style={{ fontSize: 12 }}>{h.boughtAt} → {h.soldAt}</div><div className="muted mono" style={{ fontSize: 11 }}>{h.daysHeld} jours</div></td>
                    <td className="right num">{window.fmt.eur(h.investments[me.id])}</td>
                    <td><div style={{ display: "flex", alignItems: "center", gap: 8 }}><div style={{ width: 90, height: 6, background: "var(--surface-2)", borderRadius: 999 }}><div style={{ width: (h.ratio*100)+"%", height: 6, background: "var(--accent)", borderRadius: 999 }}></div></div><span className="mono" style={{ fontSize: 11.5 }}>{(h.ratio*100).toFixed(0)} %</span></div></td>
                    <td className="right num" style={{ color: "var(--pos)", fontWeight: 500 }}>+ {window.fmt.eur(h.myShare)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="grid grid-2" style={{ marginTop: 18 }}>
            <div className="card">
              <div className="card-head"><div className="card-title">Mon historique de votes</div></div>
              <div className="card-pad">
                <div className="kpi-row" style={{ padding: 0 }}>
                  <div className="kpi"><span className="kpi-lbl">Partant</span><span className="kpi-val">14</span></div>
                  <div className="kpi"><span className="kpi-lbl">Refusé</span><span className="kpi-val">22</span></div>
                  <div className="kpi"><span className="kpi-lbl">Taux d'accord équipe</span><span className="kpi-val">73 %</span></div>
                </div>
              </div>
            </div>
            <div className="card">
              <div className="card-head"><div className="card-title">Préférences</div></div>
              <div className="card-pad vstack">
                <Pref label="Notifications nouvelle annonce" v="Activé" />
                <Pref label="Rappel vote en attente" v="24h" />
                <Pref label="Email récap hebdo" v="Désactivé" />
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
};

const Pref = ({ label, v }) => (
  <div className="hstack" style={{ padding: "6px 0", borderBottom: "1px solid var(--border-soft)" }}>
    <span style={{ flex: 1 }}>{label}</span>
    <span className="muted mono" style={{ fontSize: 12 }}>{v}</span>
  </div>
);

Object.assign(window, {
  DashboardPage, PropositionsPage, PropositionDetailPage, ProfilePage,
  StatCard, Comment,
});
