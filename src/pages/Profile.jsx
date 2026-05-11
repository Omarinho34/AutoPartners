// Profile — page personnelle (parts, solde, préférences)

const ProfilePage = () => {
  const me = window.USER_BY_ID(window.ME);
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
        actions={
          <button type="button" className="tb-btn" onClick={() => window.AppUI?.notice("Les paramètres de profil arrivent bientôt.")}>
            <Icon name="settings" size={14} /> Paramètres
          </button>
        } />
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

window.PAGES = window.PAGES || {};
window.PAGES.profile = ProfilePage;
