// ProjectDetail — fiche détaillée d'un projet.
// Deux modes selon p.state :
//   - "pending" : UI dédiée → confirmer l'achat (prix + date) ou annuler
//   - autres   : suivi complet (dépenses, ratios, timeline, mise en vente)

const ProjectDetailPage = ({ id, setRoute }) => {
  const p = window.PROJECTS.find(x => x.id === id) || window.PROJECTS[0];

  // Le projet pending n'a pas encore boughtPrice/boughtAt — UI dédiée.
  if (p && p.state === "pending") {
    return <PendingProjectView p={p} setRoute={setRoute} />;
  }

  const t = window.projectTotals(p);
  const totalInvest = t.invest;
  const stateInfo = window.STATES[p.state];

  // États locaux
  const [target,  setTarget]  = React.useState(String(p.targetSell ?? ""));
  const [addOpen, setAddOpen] = React.useState(false);
  const [newLbl,  setNewLbl]  = React.useState("");
  const [newCost, setNewCost] = React.useState("");
  const [newDone, setNewDone] = React.useState(false);
  const [busy,    setBusy]    = React.useState(false);

  const refresh = () => window.API.refresh(["project", "projects", "activities", "nav", "monthly"]);

  // ─── Handlers ─────────────────────────────────────────────────────────
  async function toggleExpense(expense) {
    setBusy(true);
    try {
      // Les ids côté front sont "e<bigint>", il faut renvoyer l'id numérique.
      const expenseId = expense.id.replace(/^e/, "");
      await window.API.patchJSON(
        `/api/projects/${p.id}/expenses/${expenseId}`,
        { done: !expense.done }
      );
      await refresh();
    } catch (e) {
      window.AppUI?.notice(`Erreur : ${e.message}`);
    } finally {
      setBusy(false);
    }
  }

  async function addExpense(e) {
    e.preventDefault();
    if (!newLbl.trim() || !newCost) return;
    setBusy(true);
    try {
      await window.API.postJSON(`/api/projects/${p.id}/expenses`, {
        label: newLbl.trim(),
        cost:  Number(newCost),
        done:  newDone,
      });
      setNewLbl(""); setNewCost(""); setNewDone(false); setAddOpen(false);
      await refresh();
      window.AppUI?.notice("Dépense ajoutée.");
    } catch (err) {
      window.AppUI?.notice(`Erreur : ${err.message}`);
    } finally {
      setBusy(false);
    }
  }

  async function saveTarget() {
    const next = Number(target);
    if (!Number.isFinite(next) || next < 0) {
      window.AppUI?.notice("Prix de revente invalide.");
      setTarget(String(p.targetSell ?? ""));
      return;
    }
    if (next === (p.targetSell ?? 0)) return; // pas de changement
    try {
      await window.API.patchJSON(`/api/projects/${p.id}`, { targetSell: next });
      await refresh();
    } catch (e) {
      window.AppUI?.notice(`Erreur : ${e.message}`);
    }
  }

  // Cycle d'état : repair → ready → listed → sold
  const NEXT_STATE = { repair: "ready", ready: "listed", listed: "sold" };
  const nextStateLabel = (() => {
    switch (p.state) {
      case "repair": return "Marquer prêt à vendre";
      case "ready":  return "Mettre en vente";
      case "listed": return "Marquer vendu";
      default:       return null;
    }
  })();
  async function advanceState() {
    const next = NEXT_STATE[p.state];
    if (!next) return;
    let extras = {};
    if (next === "sold") {
      const raw = window.prompt("Prix de vente final (€) ?", String(p.targetSell ?? ""));
      if (raw == null) return;
      const sold = Number(raw);
      if (!Number.isFinite(sold) || sold <= 0) {
        window.AppUI?.notice("Prix invalide.");
        return;
      }
      extras = { soldPrice: sold };
    }
    setBusy(true);
    try {
      await window.API.patchJSON(`/api/projects/${p.id}`, { state: next, ...extras });
      await refresh();
      window.AppUI?.notice(
        next === "sold"   ? "Affaire clôturée 🎉" :
        next === "listed" ? "Annonce publiée." :
                            "Statut mis à jour."
      );
      if (next === "sold") setRoute({ page: "history" });
    } catch (e) {
      window.AppUI?.notice(`Erreur : ${e.message}`);
    } finally {
      setBusy(false);
    }
  }

  const steps = [
    { lbl: "Annonce repérée",   sub: "—",                                                                          state: "done" },
    { lbl: "Vote équipe (3/3)", sub: "—",                                                                          state: "done" },
    { lbl: "Achat négocié",     sub: `${p.boughtAt} · ${window.fmt.eur(p.boughtPrice)} (- ${window.fmt.eur(p.askPrice - p.boughtPrice)})`, state: "done" },
    { lbl: "Réparations",       sub: `${p.expenses.filter(e=>e.done).length}/${p.expenses.length} faites · ${window.fmt.eur(t.spent)} engagé`, state: p.state === "repair" ? "cur" : "done" },
    { lbl: "Prête à vendre",    sub: p.state === "ready" || p.state === "listed" || p.state === "sold" ? "Atelier OK" : "—", state: p.state === "ready" ? "cur" : (p.state === "listed" || p.state === "sold" ? "done" : "todo") },
    { lbl: "Mise en vente",     sub: p.listingDate || "—",                                                         state: p.state === "listed" ? "cur" : (p.state === "sold" ? "done" : "todo") },
    { lbl: "Vendu",             sub: p.state === "sold" ? "Clôturé" : "—",                                          state: p.state === "sold" ? "done" : "todo" },
  ];

  return (
    <>
      <Topbar crumbs={["Atelier", "Projets", p.title]}
        actions={
          <>
            <button type="button" className="tb-btn" onClick={() => setAddOpen(true)} disabled={busy}>
              <Icon name="receipt" size={13} /> Ajouter dépense
            </button>
            {nextStateLabel && (
              <button
                type="button"
                className="tb-btn tb-btn-primary"
                onClick={advanceState}
                disabled={busy}
              >
                <Icon name="tag" size={13} /> {nextStateLabel}
              </button>
            )}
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
                  <button type="button" className="btn btn-sm" onClick={() => setAddOpen(v => !v)} disabled={busy}>
                    <Icon name="plus" size={12} /> Ajouter
                  </button>
                </div>

                {addOpen && (
                  <form onSubmit={addExpense} className="hstack" style={{ padding: "12px 18px", gap: 10, borderBottom: "1px solid var(--border-soft)", background: "var(--bg-2)" }}>
                    <input
                      className="input"
                      style={{ flex: 2 }}
                      placeholder="Libellé (ex. Pneus AR x2)"
                      value={newLbl}
                      onChange={(e) => setNewLbl(e.target.value)}
                      autoFocus
                      required
                    />
                    <div className="input-suffix" style={{ width: 130 }}>
                      <input
                        type="number"
                        min={0}
                        className="input mono"
                        placeholder="0"
                        value={newCost}
                        onChange={(e) => setNewCost(e.target.value)}
                        required
                      />
                      <span>€</span>
                    </div>
                    <label className="hstack" style={{ fontSize: 12, gap: 6 }}>
                      <input
                        type="checkbox"
                        checked={newDone}
                        onChange={(e) => setNewDone(e.target.checked)}
                      />
                      Déjà faite
                    </label>
                    <button type="submit" className="btn btn-primary btn-sm" disabled={busy}>
                      Ajouter
                    </button>
                    <button type="button" className="btn btn-ghost btn-sm" onClick={() => setAddOpen(false)}>
                      Annuler
                    </button>
                  </form>
                )}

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
                            <button
                              type="button"
                              onClick={() => toggleExpense(e)}
                              disabled={busy}
                              title={e.done ? "Marquer non faite" : "Marquer faite"}
                              style={{
                                width: 18, height: 18, borderRadius: 5,
                                border: "1.5px solid " + (e.done ? "var(--accent)" : "var(--border-strong)"),
                                background: e.done ? "var(--accent)" : "transparent",
                                color: "var(--accent-fg)",
                                display: "grid", placeItems: "center",
                                cursor: "pointer", padding: 0,
                              }}
                            >
                              {e.done && <Icon name="check" size={11} stroke={3} />}
                            </button>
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
                    const ratio = totalInvest ? a / totalInvest : 0;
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
                  <button type="button" className="btn btn-sm" onClick={() => window.AppUI?.notice("L'upload de photos arrive bientôt.")}><Icon name="camera" size={12} /> Ajouter</button>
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
                      <input
                        type="number"
                        min={0}
                        className="input mono"
                        value={target}
                        onChange={(e) => setTarget(e.target.value)}
                        onBlur={saveTarget}
                        onKeyDown={(e) => { if (e.key === "Enter") e.currentTarget.blur(); }}
                      />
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

// ─── Vue spécifique : projet en attente d'achat ───────────────────────────
// Affiché tant que p.state === "pending" : confirmer l'achat (prix + date)
// ou annuler (supprime le projet, garde la proposition d'origine).
function PendingProjectView({ p, setRoute }) {
  const totalInvest = Object.values(p.investments).reduce((a, b) => a + b, 0);
  const today = new Date().toISOString().slice(0, 10);

  const [price, setPrice] = React.useState(String(p.askPrice ?? ""));
  const [date,  setDate]  = React.useState(today);
  const [busy,  setBusy]  = React.useState(false);

  async function confirmPurchase(e) {
    e?.preventDefault?.();
    const boughtPrice = Number(price);
    if (!Number.isFinite(boughtPrice) || boughtPrice <= 0) {
      window.AppUI?.notice("Prix d'achat invalide.");
      return;
    }
    setBusy(true);
    try {
      await window.API.postJSON(`/api/projects/${p.id}/confirm-purchase`, {
        boughtPrice,
        boughtAt: date,
      });
      window.AppUI?.notice("Achat confirmé — projet en réparation.");
      await window.API.refresh(["project", "projects", "activities", "nav", "monthly"]);
    } catch (err) {
      window.AppUI?.notice(`Erreur : ${err.message}`);
    } finally {
      setBusy(false);
    }
  }

  async function cancelProject() {
    if (!confirm(
      `Annuler le projet "${p.title}" ?\n\n` +
      `Le projet et ses investissements seront définitivement supprimés. ` +
      `La proposition d'origine reste disponible dans Propositions → Validées.`
    )) return;
    setBusy(true);
    try {
      await window.API.deleteJSON(`/api/projects/${p.id}`);
      window.AppUI?.notice("Projet annulé.");
      setRoute({ page: "projects" });
    } catch (err) {
      window.AppUI?.notice(`Erreur : ${err.message}`);
      setBusy(false);
    }
  }

  return (
    <>
      <Topbar crumbs={["Atelier", "Projets", p.title]}
        actions={
          <>
            <button type="button" className="tb-btn" onClick={cancelProject} disabled={busy}>
              <Icon name="x" size={13} /> Annuler le projet
            </button>
            <button
              type="button"
              className="tb-btn tb-btn-primary"
              onClick={confirmPurchase}
              disabled={busy || !price}
            >
              <Icon name="check" size={13} /> Confirmer l'achat
            </button>
          </>
        } />
      <div className="content">
        <div className="content-wide">
          <button className="btn btn-ghost btn-sm" onClick={() => setRoute({ page: "projects" })}>
            <Icon name="chev_l" size={12} /> Retour aux projets
          </button>

          {/* Bandeau d'état */}
          <div className="card" style={{ marginTop: 14, overflow: "hidden" }}>
            <div style={{ display: "grid", gridTemplateColumns: "360px 1fr" }}>
              <div style={{ height: 220 }}><VehPlaceholder label="photo principale" /></div>
              <div style={{ padding: 22 }}>
                <div className="hstack">
                  <Badge tone="warn">En attente d'achat</Badge>
                  <span className="muted mono" style={{ fontSize: 11.5 }}>· réf {p.id}</span>
                  {p.propositionId && (
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      style={{ marginLeft: 4 }}
                      onClick={() => setRoute({ page: "propositionDetail", id: p.propositionId })}
                    >
                      Voir la proposition <Icon name="chev_r" size={12} />
                    </button>
                  )}
                </div>
                <div className="h1" style={{ marginTop: 8 }}>{p.title}</div>
                <div className="muted" style={{ marginTop: 4 }}>{p.year} · {window.fmt.km(p.km)} · Prix demandé {window.fmt.eur(p.askPrice)}</div>

                <div className="grid grid-3" style={{ marginTop: 18, gap: 18 }}>
                  <Kpi lbl="Prix demandé"     v={window.fmt.eur(p.askPrice)} sub="prix de l'annonce" />
                  <Kpi lbl="Budget réuni"     v={window.fmt.eur(totalInvest)} sub={`${Object.keys(p.investments).length} associé${Object.keys(p.investments).length > 1 ? "s" : ""}`} />
                  <Kpi lbl="Marge vs budget"  v={(totalInvest >= p.askPrice ? "+ " : "") + window.fmt.eur(totalInvest - p.askPrice)} positive={totalInvest >= p.askPrice} />
                </div>
              </div>
            </div>
          </div>

          <div className="grid grid-dash" style={{ gridTemplateColumns: "1.6fr 1fr", marginTop: 18 }}>
            {/* LEFT : formulaire de confirmation */}
            <div className="card">
              <div className="card-head">
                <div>
                  <div className="card-title">Confirmer l'achat</div>
                  <div className="card-sub">Renseigne le prix négocié et la date d'achat</div>
                </div>
              </div>
              <form onSubmit={confirmPurchase} className="card-pad vstack" style={{ gap: 14 }}>
                <div className="field">
                  <label className="field-lbl">Prix d'achat négocié</label>
                  <div className="input-suffix">
                    <input
                      type="number"
                      min={1}
                      className="input mono"
                      value={price}
                      onChange={(e) => setPrice(e.target.value)}
                      placeholder={String(p.askPrice)}
                      required
                    />
                    <span>€</span>
                  </div>
                  <div className="muted" style={{ fontSize: 11.5, marginTop: 4 }}>
                    Annoncé à {window.fmt.eur(p.askPrice)} — si tu as négocié plus bas, c'est ici.
                  </div>
                </div>
                <div className="field">
                  <label className="field-lbl">Date d'achat</label>
                  <input
                    type="date"
                    className="input mono"
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    required
                  />
                </div>
                <div className="hstack" style={{ marginTop: 4, gap: 8 }}>
                  <button type="submit" className="btn btn-primary" disabled={busy}>
                    <Icon name="check" size={13} /> {busy ? "…" : "Confirmer l'achat"}
                  </button>
                  <button type="button" className="btn" onClick={cancelProject} disabled={busy}>
                    <Icon name="x" size={13} /> Annuler le projet
                  </button>
                </div>
                <div className="muted" style={{ fontSize: 11.5, lineHeight: 1.6, marginTop: 4 }}>
                  Une fois confirmé, le projet passe en réparation. Tu pourras alors enregistrer les dépenses, fixer le prix de revente, puis le mettre en vente.
                </div>
              </form>
            </div>

            {/* RIGHT : récap budget */}
            <div className="card">
              <div className="card-head">
                <div className="card-title">Budget engagé par associé</div>
                <span className="card-sub">total {window.fmt.eur(totalInvest)}</span>
              </div>
              <div style={{ padding: "10px 18px 18px" }}>
                {window.USERS.map(u => {
                  const a = p.investments[u.id] || 0;
                  const ratio = totalInvest ? a / totalInvest : 0;
                  return (
                    <div key={u.id} className="vote-row">
                      <div className="vote-name"><Avatar id={u.id} /><span>{u.name}</span></div>
                      <div className="vote-bar-wrap">
                        <div className="vote-bar-fill" style={{ width: (ratio * 100) + "%" }}></div>
                      </div>
                      <div className="vote-amt">
                        {a > 0
                          ? <>{window.fmt.eur(a)} <span className="muted">· {(ratio * 100).toFixed(0)} %</span></>
                          : <span className="muted">—</span>}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}

window.PAGES = window.PAGES || {};
window.PAGES.projectDetail = ProjectDetailPage;
