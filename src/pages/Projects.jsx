// Projects — véhicules acquis (et en attente d'achat).
// Le cycle de vie démarre à "pending" (validation de la proposition,
// achat pas encore confirmé) puis enchaîne repair → ready → listed → sold.

const ProjectsPage = ({ setRoute }) => {
  const [tab, setTab] = React.useState("all");
  const all = window.PROJECTS || [];
  const list = all.filter(p => tab === "all" || p.state === tab);

  // Counts dynamiques par état (utiles dès qu'on bascule un projet).
  const counts = {
    all:     all.length,
    pending: all.filter(p => p.state === "pending").length,
    repair:  all.filter(p => p.state === "repair").length,
    ready:   all.filter(p => p.state === "ready").length,
    listed:  all.filter(p => p.state === "listed").length,
  };

  // Stats financières — on ne compte que les projets non-pending pour
  // les "dépenses" et la "marge projetée" (pas pertinent avant achat).
  const active = all.filter(p => p.state !== "pending");
  const stat = {
    capital:  all.reduce((a,p) => a + Object.values(p.investments).reduce((b,c) => b+c, 0), 0),
    spent:    active.reduce((a,p) => a + p.expenses.filter(e =>  e.done).reduce((b,e) => b+e.cost, 0), 0),
    planned:  active.reduce((a,p) => a + p.expenses.filter(e => !e.done).reduce((b,e) => b+e.cost, 0), 0),
    margin:   active.reduce((a,p) => a + window.projectTotals(p).projMargin, 0),
  };

  return (
    <>
      <Topbar crumbs={["Atelier", "Projets"]}
        actions={
          <button type="button" className="tb-btn tb-btn-primary" onClick={() => setRoute({ page: "propositions" })}>
            <Icon name="plus" size={14} /> Nouvelle acquisition
          </button>
        } />
      <div className="content">
        <div className="content-wide">
          <div className="hstack">
            <div>
              <div className="h1">Projets</div>
              <div className="muted" style={{ marginTop: 4 }}>
                Véhicules validés — en attente d'achat, en réparation, ou en vente.
              </div>
            </div>
            <div className="grow" />
            <button type="button" className="btn" onClick={() => window.AppUI?.notice("Le tri des projets arrive bientôt.")}><Icon name="sort" size={14} /> Trier</button>
            <button type="button" className="btn" onClick={() => window.AppUI?.notice("Les filtres projets arrivent bientôt.")}><Icon name="filter" size={14} /> Filtres</button>
          </div>

          <div className="grid grid-4" style={{ marginTop: 22 }}>
            <StatCard label="Capital engagé" value={window.fmt.eur(stat.capital)} sub={`${counts.all} véhicule${counts.all > 1 ? "s" : ""}`} />
            <StatCard label="Dépensé en réparations" value={window.fmt.eur(stat.spent)} sub="réalisé à date" />
            <StatCard label="Restant à faire" value={window.fmt.eur(stat.planned)} sub={`${active.reduce((a,p) => a + p.expenses.filter(e => !e.done).length, 0)} tâches`} />
            <StatCard label="Marge projetée" value={(stat.margin >= 0 ? "+ " : "") + window.fmt.eur(stat.margin)} positive={stat.margin >= 0} delta="estimation" sparkData={[100, 220, 480, 600]} />
          </div>

          <div className="tabs" style={{ marginTop: 22 }}>
            <button className={`tab ${tab === "all"     ? "active" : ""}`} onClick={() => setTab("all")}>Tous <span className="count">{counts.all}</span></button>
            <button className={`tab ${tab === "pending" ? "active" : ""}`} onClick={() => setTab("pending")}>En attente d'achat <span className="count">{counts.pending}</span></button>
            <button className={`tab ${tab === "repair"  ? "active" : ""}`} onClick={() => setTab("repair")}>En réparation <span className="count">{counts.repair}</span></button>
            <button className={`tab ${tab === "ready"   ? "active" : ""}`} onClick={() => setTab("ready")}>Prêtes à vendre <span className="count">{counts.ready}</span></button>
            <button className={`tab ${tab === "listed"  ? "active" : ""}`} onClick={() => setTab("listed")}>En vente <span className="count">{counts.listed}</span></button>
          </div>

          {list.length === 0 ? (
            <div className="muted" style={{ padding: 24, textAlign: "center" }}>
              Aucun projet dans cet onglet.
            </div>
          ) : (
            <div className="grid grid-3" style={{ gap: 16 }}>
              {list.map(p => <ProjectCard key={p.id} p={p} onOpen={() => setRoute({ page: "projectDetail", id: p.id })} />)}
            </div>
          )}
        </div>
      </div>
    </>
  );
};

const ProjectCard = ({ p, onOpen }) => {
  const t = window.projectTotals(p);
  const totalToDo = p.expenses.length;
  const done = p.expenses.filter(e => e.done).length;
  const isPending = p.state === "pending";

  return (
    <div className="veh" onClick={onOpen}>
      <div className="veh-img">
        <Icon name="image" size={28} />
        <div className="veh-img-state"><Badge tone={window.STATES[p.state].cls}>{window.STATES[p.state].label}</Badge></div>
        <div className="veh-img-tag">{p.id}</div>
      </div>
      <div className="veh-body">
        <div className="veh-title">{p.title}</div>
        <div className="veh-meta">
          <span>{p.year}</span><span>·</span><span>{window.fmt.km(p.km)}</span>
        </div>

        {isPending ? (
          // Carte simplifiée pour les projets pending : prix d'achat
          // pas encore connu, on affiche le budget réuni à la place.
          <div className="hstack" style={{ marginTop: 8, justifyContent: "space-between" }}>
            <div>
              <div className="muted" style={{ fontSize: 10.5, textTransform: "uppercase", letterSpacing: ".06em" }}>Budget réuni</div>
              <div className="mono" style={{ fontSize: 14 }}>{window.fmt.eur(t.invest)}</div>
            </div>
            <div>
              <div className="muted" style={{ fontSize: 10.5, textTransform: "uppercase", letterSpacing: ".06em" }}>Prix demandé</div>
              <div className="mono" style={{ fontSize: 14 }}>{window.fmt.eur(p.askPrice)}</div>
            </div>
            <div style={{ textAlign: "right" }}>
              <div className="muted" style={{ fontSize: 10.5, textTransform: "uppercase", letterSpacing: ".06em" }}>Statut</div>
              <div className="mono" style={{ fontSize: 12, color: "var(--warn)" }}>achat à confirmer</div>
            </div>
          </div>
        ) : (
          <>
            <div className="hstack" style={{ marginTop: 8, justifyContent: "space-between" }}>
              <div>
                <div className="muted" style={{ fontSize: 10.5, textTransform: "uppercase", letterSpacing: ".06em" }}>Achat</div>
                <div className="mono" style={{ fontSize: 14 }}>{window.fmt.eur(p.boughtPrice)}</div>
              </div>
              <div>
                <div className="muted" style={{ fontSize: 10.5, textTransform: "uppercase", letterSpacing: ".06em" }}>Frais</div>
                <div className="mono" style={{ fontSize: 14 }}>{window.fmt.eur(t.spent)}</div>
              </div>
              <div style={{ textAlign: "right" }}>
                <div className="muted" style={{ fontSize: 10.5, textTransform: "uppercase", letterSpacing: ".06em" }}>Marge proj.</div>
                <div className="mono" style={{ fontSize: 14, color: t.projMargin >= 0 ? "var(--pos)" : "var(--neg)" }}>
                  {t.projMargin >= 0 ? "+ " : ""}{window.fmt.eur(t.projMargin)}
                </div>
              </div>
            </div>
            <div style={{ marginTop: 10 }}>
              <div className="hstack muted mono" style={{ fontSize: 11, marginBottom: 4 }}>
                <span>Réparations</span><span className="grow" /><span>{done}/{totalToDo}</span>
              </div>
              <div className="prog">
                <div className="prog-fill" style={{ width: (totalToDo ? done/totalToDo*100 : 0) + "%" }}></div>
              </div>
            </div>
          </>
        )}
      </div>
      <div className="veh-foot">
        <AvatarGroup ids={Object.keys(p.investments)} />
        <span className="muted mono" style={{ fontSize: 11 }}>
          {isPending ? "À acheter" : `Acheté ${p.boughtAt}`}
        </span>
      </div>
    </div>
  );
};

window.PAGES = window.PAGES || {};
window.PAGES.projects = ProjectsPage;
