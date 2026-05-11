// Dashboard — vue d'ensemble de l'atelier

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

window.PAGES = window.PAGES || {};
window.PAGES.dashboard = DashboardPage;
