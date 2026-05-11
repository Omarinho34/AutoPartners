// Pages 2/2: Projects list, Project Detail, Sales, History

// ============================================================
// PROJECTS LIST
// ============================================================
const ProjectsPage = ({ setRoute }) => {
  const [tab, setTab] = React.useState("all");
  const list = window.PROJECTS.filter(p => tab === "all" || p.state === tab);
  return (
    <>
      <Topbar crumbs={["Atelier", "Projets"]}
        actions={<button className="tb-btn tb-btn-primary"><Icon name="plus" size={14} /> Nouvelle acquisition</button>} />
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
            <button className="btn"><Icon name="sort" size={14} /> Trier</button>
            <button className="btn"><Icon name="filter" size={14} /> Filtres</button>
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

// ============================================================
// PROJECT DETAIL
// ============================================================
const ProjectDetailPage = ({ id, setRoute }) => {
  const p = window.PROJECTS.find(x => x.id === id) || window.PROJECTS[0];
  const t = window.projectTotals(p);
  const totalInvest = t.invest;
  const stateInfo = window.STATES[p.state];

  // Build timeline
  const steps = [
    { lbl: "Annonce repérée",   sub: "9 avr 2026",          state: "done" },
    { lbl: "Vote équipe (3/3)", sub: "10 avr 2026",         state: "done" },
    { lbl: "Achat négocié",     sub: `${p.boughtAt} · ${window.fmt.eur(p.boughtPrice)} (- ${window.fmt.eur(p.askPrice - p.boughtPrice)})`, state: "done" },
    { lbl: "Réparations",       sub: `${p.expenses.filter(e=>e.done).length}/${p.expenses.length} faites · ${window.fmt.eur(t.spent)} engagé`, state: p.state === "repair" ? "cur" : "done" },
    { lbl: "Prête à vendre",    sub: p.state === "ready" || p.state === "listed" ? "Atelier OK" : "—", state: p.state === "ready" ? "cur" : (p.state === "listed" ? "done" : "todo") },
    { lbl: "Mise en vente",     sub: p.listingDate || "—", state: p.state === "listed" ? "cur" : "todo" },
    { lbl: "Vendu",             sub: "—",                  state: "todo" },
  ];

  return (
    <>
      <Topbar crumbs={["Atelier", "Projets", p.title]}
        actions={
          <>
            <button className="tb-btn"><Icon name="receipt" size={13} /> Ajouter dépense</button>
            <button className="tb-btn tb-btn-primary"><Icon name="tag" size={13} /> {p.state === "listed" ? "Marquer vendu" : "Mettre en vente"}</button>
          </>
        } />
      <div className="content">
        <div className="content-wide">
          <button className="btn btn-ghost btn-sm" onClick={() => setRoute({ page: "projects" })}>
            <Icon name="chev_l" size={12} /> Retour aux projets
          </button>

          {/* Header */}
          <div className="card" style={{ marginTop: 14, overflow: "hidden" }}>
            <div style={{ display: "grid", gridTemplateColumns: "360px 1fr" }}>
              <div style={{ height: 220 }}><VehPlaceholder label="photo principale" /></div>
              <div style={{ padding: 22 }}>
                <div className="hstack">
                  <Badge tone={stateInfo.cls}>{stateInfo.label}</Badge>
                  <span className="muted mono" style={{ fontSize: 11.5 }}>· réf {p.id}</span>
                </div>
                <div className="h1" style={{ marginTop: 8 }}>{p.title}</div>
                <div className="muted" style={{ marginTop: 4 }}>{p.year} · {window.fmt.km(p.km)} · Acheté le {p.boughtAt}</div>
                <div className="grid grid-4" style={{ marginTop: 18, gap: 18 }}>
                  <Kpi lbl="Achat" v={window.fmt.eur(p.boughtPrice)} sub={`négocié - ${window.fmt.eur(p.askPrice - p.boughtPrice)}`} />
                  <Kpi lbl="Investissement" v={window.fmt.eur(totalInvest)} sub="capital équipe" />
                  <Kpi lbl="Dépenses réelles" v={window.fmt.eur(t.spent)} sub={`+ ${window.fmt.eur(t.planned)} prévu`} />
                  <Kpi lbl="Marge projetée" v={"+ " + window.fmt.eur(t.projMargin)} sub={`vente cible ${window.fmt.eur(p.targetSell)}`} positive />
                </div>
              </div>
            </div>
          </div>

          {/* Body */}
          <div className="grid grid-dash" style={{ gridTemplateColumns: "1.6fr 1fr", marginTop: 18 }}>
            <div className="vstack">

              {/* Réparations */}
              <div className="card">
                <div className="card-head">
                  <div>
                    <div className="card-title">Réparations & dépenses</div>
                    <div className="card-sub">{p.expenses.filter(e=>e.done).length}/{p.expenses.length} faites</div>
                  </div>
                  <button className="btn btn-sm"><Icon name="plus" size={12} /> Ajouter</button>
                </div>
                <table className="table">
                  <thead>
                    <tr>
                      <th style={{ width: 32 }}></th>
                      <th>Tâche</th>
                      <th>Réalisé par</th>
                      <th>Date</th>
                      <th className="right">Coût</th>
                    </tr>
                  </thead>
                  <tbody>
                    {p.expenses.map(e => (
                      <tr key={e.id}>
                        <td>
                          <div style={{
                            width: 18, height: 18, borderRadius: 5,
                            border: "1.5px solid " + (e.done ? "var(--accent)" : "var(--border-strong)"),
                            background: e.done ? "var(--accent)" : "transparent",
                            color: "var(--accent-fg)",
                            display: "grid", placeItems: "center"
                          }}>
                            {e.done && <Icon name="check" size={11} stroke={3} />}
                          </div>
                        </td>
                        <td><span style={{ textDecoration: e.done ? "none" : "none", color: e.done ? "var(--fg-2)" : "var(--fg)" }}>{e.label}</span></td>
                        <td><div className="hstack" style={{ gap: 6 }}><Avatar id={e.by} size={20} /><span style={{ fontSize: 12 }}>{window.USER_BY_ID(e.by).name}</span></div></td>
                        <td><span className="mono muted" style={{ fontSize: 11.5 }}>{e.date}</span></td>
                        <td className="right num">{e.done ? window.fmt.eur(e.cost) : <span className="muted">~ {window.fmt.eur(e.cost)}</span>}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                <div className="kpi-row" style={{ borderTop: "1px solid var(--border-soft)" }}>
                  <div className="kpi"><span className="kpi-lbl">Réalisé</span><span className="kpi-val">{window.fmt.eur(t.spent)}</span></div>
                  <div className="kpi"><span className="kpi-lbl">Prévu</span><span className="kpi-val muted">{window.fmt.eur(t.planned)}</span></div>
                  <div className="kpi"><span className="kpi-lbl">Total estimé</span><span className="kpi-val">{window.fmt.eur(t.spent + t.planned)}</span></div>
                </div>
              </div>

              {/* Investissements */}
              <div className="card">
                <div className="card-head">
                  <div className="card-title">Investissements & ratios</div>
                  <span className="card-sub">total {window.fmt.eur(totalInvest)}</span>
                </div>
                <div style={{ padding: "10px 18px 18px" }}>
                  {window.USERS.map(u => {
                    const a = p.investments[u.id] || 0;
                    const ratio = a / totalInvest;
                    return (
                      <div key={u.id} className="vote-row">
                        <div className="vote-name"><Avatar id={u.id} /><span>{u.name}</span></div>
                        <div className="vote-bar-wrap"><div className="vote-bar-fill" style={{ width: (ratio*100)+"%" }}></div></div>
                        <div className="vote-amt">{window.fmt.eur(a)} <span className="muted">· {(ratio*100).toFixed(0)} %</span></div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Photos */}
              <div className="card">
                <div className="card-head">
                  <div className="card-title">Photos avant / après</div>
                  <button className="btn btn-sm"><Icon name="camera" size={12} /> Ajouter</button>
                </div>
                <div style={{ padding: 18, display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 12 }}>
                  {["avant aile", "avant intérieur", "après aile", "après détailing"].map((lbl, i) => (
                    <div key={i} style={{ height: 110 }}><VehPlaceholder label={lbl} /></div>
                  ))}
                </div>
              </div>
            </div>

            {/* Right column */}
            <div className="vstack">
              {/* Timeline */}
              <div className="card">
                <div className="card-head"><div className="card-title">Timeline</div></div>
                <div className="card-pad">
                  <div className="tl">
                    {steps.map((s, i) => (
                      <div key={i} className="tl-item">
                        <div className={`tl-dot ${s.state}`}>{s.state === "done" && <Icon name="check" size={9} stroke={3} />}</div>
                        <div className="tl-body">
                          <div className="tl-title">{s.lbl}</div>
                          <div className="tl-meta">{s.sub}</div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Budget breakdown */}
              <div className="card">
                <div className="card-head"><div className="card-title">Reste à dépenser</div></div>
                <div className="card-pad">
                  <div className="num-xl">{window.fmt.eur(t.remaining - t.planned)}</div>
                  <div className="muted" style={{ fontSize: 12, marginTop: 4 }}>solde après réalisé & engagements</div>
                  <div className="ratio-bar" style={{ marginTop: 16 }}>
                    <div style={{ background: "var(--surface-hi)", width: (p.boughtPrice / totalInvest * 100) + "%" }}></div>
                    <div style={{ background: "var(--accent-soft)", width: (t.spent / totalInvest * 100) + "%" }}></div>
                    <div style={{ background: "var(--accent)", width: ((totalInvest - p.boughtPrice - t.spent) / totalInvest * 100) + "%" }}></div>
                  </div>
                  <div style={{ marginTop: 12, display: "flex", flexDirection: "column", gap: 8 }}>
                    <LegRow sw="var(--surface-hi)" lbl="Achat véhicule" v={window.fmt.eur(p.boughtPrice)} />
                    <LegRow sw="var(--accent-soft)" lbl="Réparations engagées" v={window.fmt.eur(t.spent)} />
                    <LegRow sw="var(--accent)" lbl="Solde disponible" v={window.fmt.eur(t.remaining)} />
                  </div>
                </div>
              </div>

              {/* Quick info */}
              <div className="card">
                <div className="card-head"><div className="card-title">Cible de revente</div></div>
                <div className="card-pad">
                  <div className="field">
                    <label className="field-lbl">Prix de revente visé</label>
                    <div className="input-suffix">
                      <input className="input mono" defaultValue={p.targetSell} />
                      <span>€</span>
                    </div>
                  </div>
                  <div className="divider"></div>
                  <table className="table" style={{ marginTop: -8 }}>
                    <tbody>
                      <tr><td className="muted">Total investi</td><td className="right num">{window.fmt.eur(p.boughtPrice + t.spent + t.planned)}</td></tr>
                      <tr><td className="muted">Marge brute proj.</td><td className="right num pos" style={{ color: "var(--pos)" }}>+ {window.fmt.eur(t.projMargin)}</td></tr>
                      <tr><td className="muted">Marge %</td><td className="right num pos" style={{ color: "var(--pos)" }}>+ {((t.projMargin / (p.boughtPrice + t.spent + t.planned)) * 100).toFixed(0)} %</td></tr>
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
};

const Kpi = ({ lbl, v, sub, positive }) => (
  <div>
    <div className="tiny">{lbl}</div>
    <div className="num-lg" style={{ marginTop: 4, color: positive ? "var(--pos)" : "var(--fg)" }}>{v}</div>
    {sub && <div className="muted mono" style={{ fontSize: 11, marginTop: 3 }}>{sub}</div>}
  </div>
);
const LegRow = ({ sw, lbl, v }) => (
  <div className="hstack" style={{ fontSize: 12 }}>
    <span style={{ width: 10, height: 10, background: sw, borderRadius: 3 }}></span>
    <span style={{ flex: 1 }}>{lbl}</span>
    <span className="mono">{v}</span>
  </div>
);

// ============================================================
// SALES (Mises en vente)
// ============================================================
const SalesPage = ({ setRoute }) => {
  const listed = window.PROJECTS.filter(p => p.state === "listed");
  const ready = window.PROJECTS.filter(p => p.state === "ready");
  return (
    <>
      <Topbar crumbs={["Atelier", "Mises en vente"]}
        actions={<button className="tb-btn tb-btn-primary"><Icon name="tag" size={13} /> Nouvelle mise en vente</button>} />
      <div className="content">
        <div className="content-wide">
          <div className="h1">Mises en vente</div>
          <div className="muted" style={{ marginTop: 4 }}>Suivi des annonces publiées et véhicules prêts à passer en ligne.</div>

          {/* In sale */}
          <div className="h2" style={{ marginTop: 28 }}>Actuellement en vente</div>
          <div className="vstack" style={{ marginTop: 12 }}>
            {listed.map(p => <SaleRow key={p.id} p={p} onOpen={() => setRoute({ page: "projectDetail", id: p.id })} />)}
          </div>

          {/* Ready */}
          <div className="h2" style={{ marginTop: 32 }}>Prêtes à passer en ligne</div>
          <div className="vstack" style={{ marginTop: 12 }}>
            {ready.map(p => (
              <div key={p.id} className="card">
                <div style={{ display: "grid", gridTemplateColumns: "180px 1fr auto", alignItems: "center" }}>
                  <div style={{ height: 110 }}><VehPlaceholder label="à mettre en ligne" /></div>
                  <div style={{ padding: "16px 20px" }}>
                    <div className="hstack"><Badge tone="info">Prête à vendre</Badge></div>
                    <div className="h2" style={{ marginTop: 6 }}>{p.title}</div>
                    <div className="muted mono" style={{ fontSize: 11.5, marginTop: 2 }}>{p.year} · {window.fmt.km(p.km)} · ref {p.id}</div>
                    <div className="hstack" style={{ marginTop: 12, gap: 28 }}>
                      <Kpi lbl="Achat" v={window.fmt.eur(p.boughtPrice)} />
                      <Kpi lbl="Frais" v={window.fmt.eur(p.expenses.filter(e=>e.done).reduce((a,e)=>a+e.cost,0))} />
                      <Kpi lbl="Cible revente" v={window.fmt.eur(p.targetSell)} positive />
                    </div>
                  </div>
                  <div style={{ padding: 20, display: "flex", flexDirection: "column", gap: 8 }}>
                    <button className="btn btn-primary"><Icon name="upload" size={13} /> Publier l'annonce</button>
                    <button className="btn">Voir le projet</button>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Helper */}
          <div className="card" style={{ marginTop: 28, padding: "16px 20px", background: "var(--bg-2)" }}>
            <div className="hstack">
              <div style={{ width: 36, height: 36, borderRadius: 10, background: "color-mix(in oklab, var(--info) 20%, transparent)", color: "var(--info)", display: "grid", placeItems: "center" }}>
                <Icon name="bullhorn" size={16} />
              </div>
              <div style={{ flex: 1 }}>
                <div className="h3">Astuce — fixer le prix de revente</div>
                <div className="muted" style={{ fontSize: 12.5, marginTop: 4, lineHeight: 1.5 }}>
                  Notre marge moyenne sur les 4 dernières affaires est de <span className="mono">+ 41 %</span> en <span className="mono">23 jours</span>. Vise un prix qui te laisse au moins <span className="mono">+ 30 %</span> de marge brute après frais.
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
};

const SaleRow = ({ p, onOpen }) => {
  const t = window.projectTotals(p);
  return (
    <div className="card">
      <div style={{ display: "grid", gridTemplateColumns: "180px 1fr 1fr auto", alignItems: "stretch" }}>
        <div style={{ minHeight: 160 }}><VehPlaceholder label={`annonce ${p.id}`} /></div>
        <div style={{ padding: "16px 20px", borderRight: "1px solid var(--border-soft)" }}>
          <div className="hstack"><Badge tone="pos">En vente</Badge><span className="muted mono" style={{ fontSize: 11 }}>publié {p.listingDate}</span></div>
          <div className="h2" style={{ marginTop: 6 }}>{p.title}</div>
          <div className="muted mono" style={{ fontSize: 11.5, marginTop: 2 }}>{p.year} · {window.fmt.km(p.km)}</div>
          <div className="hstack" style={{ marginTop: 18, gap: 24 }}>
            <Kpi lbl="Prix affiché" v={window.fmt.eur(p.targetSell)} positive />
            <Kpi lbl="Marge si vendu" v={"+ " + window.fmt.eur(p.targetSell - p.boughtPrice - t.spent)} positive />
            <Kpi lbl="Marge %" v={"+ " + (((p.targetSell - p.boughtPrice - t.spent) / (p.boughtPrice + t.spent)) * 100).toFixed(0) + " %"} positive />
          </div>
        </div>
        <div style={{ padding: "16px 20px" }}>
          <div className="tiny" style={{ marginBottom: 12 }}>Performances annonce</div>
          <div style={{ display: "flex", gap: 16 }}>
            <StatMini lbl="Vues"     v={p.listingViews} icon="search" />
            <StatMini lbl="Messages" v={p.listingMessages} icon="chat" />
            <StatMini lbl="Favoris"  v={p.listingFavs} icon="flag" />
          </div>
          <div style={{ marginTop: 18 }}>
            <div className="hstack muted mono" style={{ fontSize: 11 }}><span>Activité 7 j.</span><span className="grow" /></div>
            <div style={{ marginTop: 6 }}><Spark data={[12, 28, 35, 22, 41, 38, 52]} w={260} h={32} /></div>
          </div>
        </div>
        <div style={{ padding: 20, display: "flex", flexDirection: "column", gap: 8, borderLeft: "1px solid var(--border-soft)" }}>
          <button className="btn btn-primary">Marquer vendu</button>
          <button className="btn" onClick={onOpen}>Voir détail</button>
          <button className="btn btn-ghost btn-sm">Modifier annonce</button>
        </div>
      </div>
    </div>
  );
};

const StatMini = ({ lbl, v, icon }) => (
  <div>
    <div className="hstack muted" style={{ fontSize: 10.5, textTransform: "uppercase", letterSpacing: ".06em" }}>
      <Icon name={icon} size={11} />
      <span>{lbl}</span>
    </div>
    <div className="num-lg" style={{ fontSize: 18, marginTop: 4 }}>{v}</div>
  </div>
);

// ============================================================
// HISTORY
// ============================================================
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

Object.assign(window, {
  ProjectsPage, ProjectDetailPage, SalesPage, HistoryPage,
});
