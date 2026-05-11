// Propositions — liste des annonces en cours de vote

const PropositionsPage = ({ setRoute }) => {
  const [tab, setTab] = React.useState("vote");
  const all = window.PROPOSITIONS;
  const filtered = all.filter(p => tab === "all" ? true : p.status === tab);

  return (
    <>
      <Topbar crumbs={["Atelier", "Propositions"]}
        actions={
          <button type="button" className="tb-btn tb-btn-primary" onClick={() => window.AppUI?.notice("Le formulaire de nouvelle annonce arrive bientôt.")}>
            <Icon name="plus" size={14} /> Nouvelle annonce
          </button>
        } />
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
            <button type="button" className="btn" onClick={() => window.AppUI?.notice("L'import Leboncoin arrive bientôt.")}><Icon name="link" size={14} /> Coller URL Leboncoin</button>
            <button type="button" className="btn" onClick={() => window.AppUI?.notice("Les filtres propositions arrivent bientôt.")}><Icon name="filter" size={14} /> Filtres</button>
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

window.PAGES = window.PAGES || {};
window.PAGES.propositions = PropositionsPage;
