// History — affaires soldées avec répartition des bénéfices

const HistoryPage = () => {
  const totalProfit = window.HISTORY.reduce((a, h) => a + (h.soldPrice - h.boughtPrice - h.expenses), 0);
  const totalRev = window.HISTORY.reduce((a, h) => a + h.soldPrice, 0);
  return (
    <>
      <Topbar crumbs={["Atelier", "Historique"]}
        actions={
          <button type="button" className="tb-btn" onClick={() => exportHistoryCsv()}>
            <Icon name="download" size={13} /> Exporter
          </button>
        } />
      <div className="content">
        <div className="content-wide">
          <div className="hstack">
            <div>
              <div className="h1">Historique des affaires</div>
              <div className="muted" style={{ marginTop: 4 }}>Toutes les ventes réalisées et la répartition des bénéfices.</div>
            </div>
            <div className="grow" />
            <div className="hstack" style={{ gap: 4 }}>
              <button type="button" className="btn btn-sm" onClick={() => window.AppUI?.notice("L'année 2026 est déjà sélectionnée.")}>2026</button>
              <button type="button" className="btn btn-sm btn-ghost" onClick={() => window.AppUI?.notice("Aucune affaire 2025 chargée pour le moment.")}>2025</button>
              <button type="button" className="btn btn-sm btn-ghost" onClick={() => window.AppUI?.notice("Toutes les affaires chargées sont déjà affichées.")}>Tout</button>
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
                <button type="button" className="btn btn-sm" onClick={() => window.AppUI?.notice("Le tri par date est déjà appliqué.")}><Icon name="sort" size={12} /> Date</button>
                <button type="button" className="btn btn-sm btn-ghost" onClick={() => window.AppUI?.notice("Les filtres historique arrivent bientôt.")}><Icon name="filter" size={12} /> Filtres</button>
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

function exportHistoryCsv() {
  const rows = [
    ["Vehicule", "Annee", "Achat", "Frais", "Vente", "Benefice", "Achete le", "Vendu le", "Jours"],
    ...window.HISTORY.map((h) => {
      const margin = h.soldPrice - h.boughtPrice - h.expenses;
      return [h.title, h.year, h.boughtPrice, h.expenses, h.soldPrice, margin, h.boughtAt, h.soldAt, h.daysHeld];
    }),
  ];
  const csv = rows.map(row => row.map(csvCell).join(";")).join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "historique-garage-co.csv";
  a.click();
  URL.revokeObjectURL(url);
}

function csvCell(value) {
  return `"${String(value ?? "").replace(/"/g, '""')}"`;
}

window.PAGES = window.PAGES || {};
window.PAGES.history = HistoryPage;
