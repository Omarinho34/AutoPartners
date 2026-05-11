// ProjectDetail — fiche détaillée d'un projet en cours (réparations, ratios, timeline)

const ProjectDetailPage = ({ id, setRoute }) => {
  const p = window.PROJECTS.find(x => x.id === id) || window.PROJECTS[0];
  const t = window.projectTotals(p);
  const totalInvest = t.invest;
  const stateInfo = window.STATES[p.state];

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
            <button type="button" className="tb-btn" onClick={() => window.AppUI?.notice("L'ajout de dépense arrive bientôt.")}>
              <Icon name="receipt" size={13} /> Ajouter dépense
            </button>
            <button type="button" className="tb-btn tb-btn-primary" onClick={() => window.AppUI?.notice("La mise à jour du statut arrive bientôt.")}>
              <Icon name="tag" size={13} /> {p.state === "listed" ? "Marquer vendu" : "Mettre en vente"}
            </button>
          </>
        } />
      <div className="content">
        <div className="content-wide">
          <button className="btn btn-ghost btn-sm" onClick={() => setRoute({ page: "projects" })}>
            <Icon name="chev_l" size={12} /> Retour aux projets
          </button>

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

          <div className="grid grid-dash" style={{ gridTemplateColumns: "1.6fr 1fr", marginTop: 18 }}>
            <div className="vstack">

              <div className="card">
                <div className="card-head">
                  <div>
                    <div className="card-title">Réparations & dépenses</div>
                    <div className="card-sub">{p.expenses.filter(e=>e.done).length}/{p.expenses.length} faites</div>
                  </div>
                  <button type="button" className="btn btn-sm" onClick={() => window.AppUI?.notice("L'ajout de dépense arrive bientôt.")}><Icon name="plus" size={12} /> Ajouter</button>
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
                    {p.expenses.map(e => {
                      const assignee = e.by ? window.USER_BY_ID(e.by) : null;
                      return (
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
                          <td><span style={{ color: e.done ? "var(--fg-2)" : "var(--fg)" }}>{e.label}</span></td>
                          <td>
                            <div className="hstack" style={{ gap: 6 }}>
                              {assignee && <Avatar id={e.by} size={20} />}
                              <span className={assignee ? "" : "muted"} style={{ fontSize: 12 }}>
                                {assignee?.name || "À planifier"}
                              </span>
                            </div>
                          </td>
                          <td><span className="mono muted" style={{ fontSize: 11.5 }}>{e.date}</span></td>
                          <td className="right num">{e.done ? window.fmt.eur(e.cost) : <span className="muted">~ {window.fmt.eur(e.cost)}</span>}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
                <div className="kpi-row" style={{ borderTop: "1px solid var(--border-soft)" }}>
                  <div className="kpi"><span className="kpi-lbl">Réalisé</span><span className="kpi-val">{window.fmt.eur(t.spent)}</span></div>
                  <div className="kpi"><span className="kpi-lbl">Prévu</span><span className="kpi-val muted">{window.fmt.eur(t.planned)}</span></div>
                  <div className="kpi"><span className="kpi-lbl">Total estimé</span><span className="kpi-val">{window.fmt.eur(t.spent + t.planned)}</span></div>
                </div>
              </div>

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

              <div className="card">
                <div className="card-head">
                  <div className="card-title">Photos avant / après</div>
                  <button type="button" className="btn btn-sm" onClick={() => window.AppUI?.notice("L'ajout de photo arrive bientôt.")}><Icon name="camera" size={12} /> Ajouter</button>
                </div>
                <div style={{ padding: 18, display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 12 }}>
                  {["avant aile", "avant intérieur", "après aile", "après détailing"].map((lbl, i) => (
                    <div key={i} style={{ height: 110 }}><VehPlaceholder label={lbl} /></div>
                  ))}
                </div>
              </div>
            </div>

            <div className="vstack">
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

window.PAGES = window.PAGES || {};
window.PAGES.projectDetail = ProjectDetailPage;
