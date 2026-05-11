// Sales — mises en vente (annonces publiées + véhicules prêts).
// Câblage : publier une annonce (ready → listed) et marquer vendu (listed → sold).

const SalesPage = ({ setRoute }) => {
  const listed = window.PROJECTS.filter(p => p.state === "listed");
  const ready  = window.PROJECTS.filter(p => p.state === "ready");

  const refresh = () => window.API.refresh(["projects", "activities", "nav", "monthly"]);

  async function publish(p) {
    if (!confirm(`Publier "${p.title}" — cible ${window.fmt.eur(p.targetSell)} ?`)) return;
    try {
      await window.API.patchJSON(`/api/projects/${p.id}`, { state: "listed" });
      await refresh();
      window.AppUI?.notice("Annonce publiée.");
    } catch (e) { window.AppUI?.notice(`Erreur : ${e.message}`); }
  }

  async function markSold(p) {
    const raw = window.prompt(
      `Prix de vente final pour "${p.title}" (€) ?`,
      String(p.targetSell ?? "")
    );
    if (raw == null) return;
    const sold = Number(raw);
    if (!Number.isFinite(sold) || sold <= 0) {
      window.AppUI?.notice("Prix invalide.");
      return;
    }
    try {
      await window.API.patchJSON(`/api/projects/${p.id}`, { state: "sold", soldPrice: sold });
      await refresh();
      window.AppUI?.notice("Affaire clôturée 🎉");
      setRoute({ page: "history" });
    } catch (e) { window.AppUI?.notice(`Erreur : ${e.message}`); }
  }

  return (
    <>
      <Topbar crumbs={["Atelier", "Mises en vente"]}
        actions={
          <button type="button" className="tb-btn tb-btn-primary" onClick={() => setRoute({ page: "projects" })}>
            <Icon name="tag" size={13} /> Voir tous les projets
          </button>
        } />
      <div className="content">
        <div className="content-wide">
          <div className="h1">Mises en vente</div>
          <div className="muted" style={{ marginTop: 4 }}>Suivi des annonces publiées et véhicules prêts à passer en ligne.</div>

          <div className="h2" style={{ marginTop: 28 }}>Actuellement en vente</div>
          <div className="vstack" style={{ marginTop: 12 }}>
            {listed.length === 0 && (
              <div className="muted" style={{ fontSize: 13, padding: "8px 0" }}>Aucune annonce publiée pour l'instant.</div>
            )}
            {listed.map(p => (
              <SaleRow
                key={p.id}
                p={p}
                onOpen={() => setRoute({ page: "projectDetail", id: p.id })}
                onMarkSold={() => markSold(p)}
              />
            ))}
          </div>

          <div className="h2" style={{ marginTop: 32 }}>Prêtes à passer en ligne</div>
          <div className="vstack" style={{ marginTop: 12 }}>
            {ready.length === 0 && (
              <div className="muted" style={{ fontSize: 13, padding: "8px 0" }}>Rien en attente côté atelier.</div>
            )}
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
                    <button type="button" className="btn btn-primary" onClick={() => publish(p)}>
                      <Icon name="upload" size={13} /> Publier l'annonce
                    </button>
                    <button className="btn" onClick={() => setRoute({ page: "projectDetail", id: p.id })}>Voir le projet</button>
                  </div>
                </div>
              </div>
            ))}
          </div>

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

const SaleRow = ({ p, onOpen, onMarkSold }) => {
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
          <button type="button" className="btn btn-primary" onClick={onMarkSold}>Marquer vendu</button>
          <button className="btn" onClick={onOpen}>Voir détail</button>
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => window.AppUI?.notice("La modification d'annonce arrive bientôt.")}>Modifier annonce</button>
        </div>
      </div>
    </div>
  );
};

window.PAGES = window.PAGES || {};
window.PAGES.sales = SalesPage;
