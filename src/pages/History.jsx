// History — affaires soldées avec répartition des bénéfices

const HistoryPage = () => {
  const totalProfit = window.HISTORY.reduce((a, h) => a + (h.soldPrice - h.boughtPrice - h.expenses), 0);
  const totalRev = window.HISTORY.reduce((a, h) => a + h.soldPrice, 0);
  return (
    <>
      <Topbar crumbs={["Atelier", "Historique"]}
        actions={<button className="tb-btn"><Icon name="download" size={13} /> Exporter</button>} />
      <div className="content">
        <div className="content-wide">
          <div className="hstack">
            <div>
              <div className="h1">Historique des affaires</div>
              <div className="muted" style={{ marginTop: 4 }}>Toutes les ventes réalisées et la répartition des bénéfices.</div>
            </div>
            <div className="grow" />
            <div className="hstack" style={{ gap: 4 }}>
              <button className="btn btn-sm">2026</button>
              <button className="btn btn-sm btn-ghost">2025</button>
              <button className="btn btn-sm btn-ghost">Tout</button>
            </div>
          </div>

          <div className="grid grid-4" style={{ marginTop: 22 }}>
            <StatCard label="Affaires soldées" value={window.HISTORY.length} sub="depuis janvier" />
            <StatCard label="CA total" value={window.fmt.eur(totalRev)} sub={`moyenne ${window.fmt.eur(totalRev / window.HISTORY.length)}/véhicule`} />
            <StatCard label="Bénéfice net" value={"+ " + window.fmt.eur(totalProfit)} positive delta="+ 23 % vs 2025" sparkData={[800,1190,1480,1690,1790,2300]} />
            <StatCard label="Durée moyenne" value="24 j" sub="entre achat et revente" />
          </div>

          <div className="card" style={{ marginTop: 22 }}>
            <div className="card-head">
              <div>
                <div className="card-title">Affaires terminées</div>
                <div className="card-sub">cliquer pour voir le détail</div>
              </div>
              <div className="hstack" style={{ gap: 8 }}>
                <button className="btn btn-sm"><Icon name="sort" size={12} /> Date</button>
                <button className="btn btn-sm btn-ghost"><Icon name="filter" size={12} /> Filtres</button>
              </div>
            </div>
            <table className="table">
              <thead>
                <tr>
                  <th>Véhicule</th>
                  <th>Période</th>
                  <th className="right">Achat</th>
                  <th className="right">Frais</th>
                  <th className="right">Vente</th>
                  <th className="right">Bénéfice</th>
                  <th>Répartition</th>
                </tr>
              </thead>
              <tbody>
                {window.HISTORY.map(h => {
                  const t = window.historyTotals(h);
                  const totInv = t.totalInvest;
                  return (
                    <tr key={h.id} className="clickable">
                      <td><div style={{ fontWeight: 500 }}>{h.title}</div><div className="muted mono" style={{ fontSize: 11 }}>{h.year}</div></td>
                      <td><div className="mono" style={{ fontSize: 12 }}>{h.boughtAt} → {h.soldAt}</div><div className="muted mono" style={{ fontSize: 11 }}>{h.daysHeld} jours</div></td>
                      <td className="right num">{window.fmt.eur(h.boughtPrice)}</td>
                      <td className="right num muted">{window.fmt.eur(h.expenses)}</td>
                      <td className="right num">{window.fmt.eur(h.soldPrice)}</td>
                      <td className="right num" style={{ color: "var(--pos)", fontWeight: 500 }}>
                        + {window.fmt.eur(t.margin)}<div className="mono" style={{ fontSize: 10.5, color: "var(--pos)", opacity: .8 }}>+ {t.mPct.toFixed(0)} %</div>
                      </td>
                      <td style={{ minWidth: 280 }}>
                        <div className="ratio-bar">
                          {window.USERS.map(u => {
                            const a = h.investments[u.id] || 0;
                            const r = a / totInv;
                            const col = { omar: "oklch(0.55 0.13 30)", ilyece: "oklch(0.55 0.13 240)", youssef: "oklch(0.55 0.13 150)" }[u.id];
                            return <div key={u.id} style={{ width: (r*100)+"%", background: col }} title={`${u.name} ${(r*100).toFixed(0)}%`}></div>;
                          })}
                        </div>
                        <div className="hstack mono muted" style={{ fontSize: 11, marginTop: 6, gap: 14 }}>
                          {window.USERS.map(u => {
                            const a = h.investments[u.id] || 0;
                            const r = a / totInv;
                            return <span key={u.id}>{u.name[0]} +{window.fmt.eur(r * t.margin)}</span>;
                          })}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </>
  );
};

window.PAGES = window.PAGES || {};
window.PAGES.history = HistoryPage;
