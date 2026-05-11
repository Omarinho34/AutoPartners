// Propositions — liste des annonces en cours de vote

const PropositionsPage = ({ setRoute }) => {
  const [tab, setTab] = React.useState("vote");
  const [modalOpen, setModalOpen] = React.useState(false);
  const all = window.PROPOSITIONS || [];
  const filtered = all.filter(p => tab === "all" ? true : p.status === tab);

  const counts = {
    vote:     all.filter(p => p.status === "vote").length,
    accepted: all.filter(p => p.status === "accepted").length,
    rejected: all.filter(p => p.status === "rejected").length,
    all:      all.length,
  };

  return (
    <>
      <Topbar crumbs={["Atelier", "Propositions"]}
        actions={
          <button type="button" className="tb-btn tb-btn-primary" onClick={() => setModalOpen(true)}>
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
            <button className={`tab ${tab === "vote" ? "active" : ""}`}     onClick={() => setTab("vote")}>À voter <span className="count">{counts.vote}</span></button>
            <button className={`tab ${tab === "accepted" ? "active" : ""}`} onClick={() => setTab("accepted")}>Validées <span className="count">{counts.accepted}</span></button>
            <button className={`tab ${tab === "rejected" ? "active" : ""}`} onClick={() => setTab("rejected")}>Refusées <span className="count">{counts.rejected}</span></button>
            <button className={`tab ${tab === "all" ? "active" : ""}`}      onClick={() => setTab("all")}>Toutes <span className="count">{counts.all}</span></button>
          </div>

          {filtered.length === 0 ? (
            <div className="muted" style={{ padding: 24, textAlign: "center" }}>
              Aucune annonce dans cet onglet.
            </div>
          ) : (
            <div className="grid grid-3" style={{ gap: 16 }}>
              {filtered.map(p => <PropositionCard key={p.id} p={p} onOpen={() => setRoute({ page: "propositionDetail", id: p.id })} />)}
            </div>
          )}
        </div>
      </div>

      {modalOpen && <NewPropositionModal onClose={() => setModalOpen(false)} setRoute={setRoute} />}
    </>
  );
};

// ─── Modal nouvelle proposition ──────────────────────────────────────────

const NewPropositionModal = ({ onClose, setRoute }) => {
  const [form, setForm] = React.useState({
    title: "", year: "", km: "", askPrice: "",
    location: "", listingUrl: "", notes: "",
  });
  const [busy, setBusy] = React.useState(false);

  const update = (k) => (e) => setForm(f => ({ ...f, [k]: e.target.value }));

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    try {
      const { id } = await window.API.postJSON("/api/propositions", {
        title:      form.title.trim(),
        year:       Number(form.year),
        km:         Number(form.km),
        askPrice:   Number(form.askPrice),
        location:   form.location.trim(),
        listingUrl: form.listingUrl.trim(),
        notes:      form.notes.trim(),
      });
      window.AppUI?.notice("Annonce créée.");
      onClose();
      setRoute({ page: "propositionDetail", id });
    } catch (err) {
      window.AppUI?.notice(`Erreur : ${err.message}`);
      setBusy(false);
    }
  }

  return (
    <div
      onClick={onClose}
      style={{
        position: "fixed", inset: 0, zIndex: 40,
        background: "rgba(0,0,0,.55)",
        display: "grid", placeItems: "center", padding: 24,
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="card"
        style={{ width: "100%", maxWidth: 520, padding: 0 }}
      >
        <div className="card-head">
          <div className="card-title">Nouvelle annonce</div>
          <button type="button" className="btn btn-ghost btn-sm" onClick={onClose}>
            <Icon name="x" size={13} />
          </button>
        </div>
        <form onSubmit={submit} className="card-pad vstack" style={{ gap: 12 }}>
          <div className="field">
            <label className="field-lbl">Titre</label>
            <input className="input" required value={form.title} onChange={update("title")} placeholder="Renault Clio IV 1.5 dCi" autoFocus />
          </div>
          <div className="hstack" style={{ gap: 12 }}>
            <div className="field" style={{ flex: 1 }}>
              <label className="field-lbl">Année</label>
              <input type="number" min={1950} max={2100} className="input mono" required value={form.year} onChange={update("year")} placeholder="2014" />
            </div>
            <div className="field" style={{ flex: 1 }}>
              <label className="field-lbl">Kilométrage</label>
              <input type="number" min={0} className="input mono" required value={form.km} onChange={update("km")} placeholder="120000" />
            </div>
            <div className="field" style={{ flex: 1 }}>
              <label className="field-lbl">Prix annonce</label>
              <div className="input-suffix">
                <input type="number" min={1} className="input mono" required value={form.askPrice} onChange={update("askPrice")} placeholder="3500" />
                <span>€</span>
              </div>
            </div>
          </div>
          <div className="field">
            <label className="field-lbl">Lieu</label>
            <input className="input" value={form.location} onChange={update("location")} placeholder="Lille (59)" />
          </div>
          <div className="field">
            <label className="field-lbl">URL annonce</label>
            <input type="url" className="input mono" value={form.listingUrl} onChange={update("listingUrl")} placeholder="https://www.leboncoin.fr/..." />
          </div>
          <div className="field">
            <label className="field-lbl">Notes</label>
            <textarea
              className="input"
              rows={3}
              style={{ height: "auto", padding: 10, resize: "vertical" }}
              value={form.notes}
              onChange={update("notes")}
              placeholder="Embrayage récent, contrôle technique OK…"
            />
          </div>
          <div className="hstack" style={{ justifyContent: "flex-end", gap: 8, marginTop: 4 }}>
            <button type="button" className="btn btn-ghost" onClick={onClose} disabled={busy}>Annuler</button>
            <button type="submit" className="btn btn-primary" disabled={busy}>
              {busy ? "Création…" : "Créer l'annonce"}
            </button>
          </div>
        </form>
      </div>
    </div>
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
