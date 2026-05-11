// Projects — véhicules acquis et en cours de remise en état

const ProjectsPage = ({ setRoute }) => {
  const [tab, setTab] = React.useState("all");
  const list = window.PROJECTS.filter(p => tab === "all" || p.state === tab);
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
              <div className="h1">Projets en cours</div>
              <div className="muted" style={{ marginTop: 4 }}>
                Véhicules acquis — suivi des réparations, dépenses et mise en vente.
              </div>
            </div>
            <div className="grow" />
            <button type="button" className="btn" onClick={() => window.AppUI?.notice("Le tri des projets arrive bientôt.")}><Icon name="sort" size={14} /> Trier</button>
            <button type="button" className="btn" onClick={() => window.AppUI?.notice("Les filtres projets arrivent bientôt.")}><Icon name="filter" size={14} /> Filtres</button>
          </div>

          <div className="grid grid-4" style={{ marginTop: 22 }}>
            <StatCard label="Capital engagé" value={window.fmt.eur(window.PROJECTS.reduce((a,p)=>a+Object.values(p.investments).reduce((b,c)=>b+c,0),0))} sub="3 véhicules" />
            <StatCard label="Dépensé en réparations" value={window.fmt.eur(window.PROJECTS.reduce((a,p)=>a+p.expenses.filter(e=>e.done).reduce((b,e)=>b+e.cost,0),0))} sub="réalisé à date" />
            <StatCard label="Restant à faire" value={window.fmt.eur(window.PROJECTS.reduce((a,p)=>a+p.expenses.filter(e=>!e.done).reduce((b,e)=>b+e.cost,0),0))} sub="6 tâches" />
            <StatCard label="Marge projetée" value={"+ " + window.fmt.eur(window.PROJECTS.reduce((a,p)=>a+window.projectTotals(p).projMargin,0))} positive delta="estimation" sparkData={[100, 220, 480, 600]} />
          </div>

          <div className="tabs" style={{ marginTop: 22 }}>
            <button className={`tab ${tab === "all" ? "active" : ""}`}    onClick={() => setTab("all")}>Tous <span className="count">3</span></button>
            <button className={`tab ${tab === "repair" ? "active" : ""}`} onClick={() => setTab("repair")}>En réparation <span className="count">1</span></button>
            <button className={`tab ${tab === "ready" ? "active" : ""}`}  onClick={() => setTab("ready")}>Prêtes à vendre <span className="count">1</span></button>
            <button className={`tab ${tab === "listed" ? "active" : ""}`} onClick={() => setTab("listed")}>En vente <span className="count">1</span></button>
          </div>

          <div className="grid grid-3" style={{ gap: 16 }}>
            {list.map(p => <ProjectCard key={p.id} p={p} onOpen={() => setRoute({ page: "projectDetail", id: p.id })} />)}
          </div>
        </div>
      </div>
    </>
  );
};

const ProjectCard = ({ p, onOpen }) => {
  const t = window.projectTotals(p);
  const totalToDo = p.expenses.length;
  const done = p.expenses.filter(e => e.done).length;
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
            <div className="mono" style={{ fontSize: 14, color: "var(--pos)" }}>+ {window.fmt.eur(t.projMargin)}</div>
          </div>
        </div>
        <div style={{ marginTop: 10 }}>
          <div className="hstack muted mono" style={{ fontSize: 11, marginBottom: 4 }}>
            <span>Réparations</span><span className="grow" /><span>{done}/{totalToDo}</span>
          </div>
          <div className="prog"><div className="prog-fill" style={{ width: (done/totalToDo*100)+"%" }}></div></div>
        </div>
      </div>
      <div className="veh-foot">
        <AvatarGroup ids={Object.keys(p.investments)} />
        <span className="muted mono" style={{ fontSize: 11 }}>Acheté {p.boughtAt}</span>
      </div>
    </div>
  );
};

window.PAGES = window.PAGES || {};
window.PAGES.projects = ProjectsPage;
