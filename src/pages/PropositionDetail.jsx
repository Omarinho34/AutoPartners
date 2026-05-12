// PropositionDetail — fiche détaillée d'une proposition (vote + budget +
// simulation + discussion). Toutes les actions sont câblées sur l'API :
//   - voter pour / contre + ajuster son budget
//   - poster un commentaire
//   - valider ou rejeter l'annonce

const PropositionDetailPage = ({ id, setRoute }) => {
  const p = window.PROPOSITIONS.find(x => x.id === id) || window.PROPOSITIONS[0];
  const myVote = p.votes[window.ME] || { in: null, amount: 0 };

  // ─── États locaux pour les inputs ─────────────────────────────────────
  const [budget,   setBudget]   = React.useState(String(myVote.amount || 0));
  const [busyVote, setBusyVote] = React.useState(false);
  const [busyDec,  setBusyDec]  = React.useState(false);
  const [draft,    setDraft]    = React.useState("");
  const [busyMsg,  setBusyMsg]  = React.useState(false);

  const totalBudget = Object.values(p.votes).reduce((a, v) => a + v.amount, 0);

  // ─── Handlers ─────────────────────────────────────────────────────────
  async function castVote(voteIn) {
    setBusyVote(true);
    try {
      await window.API.postJSON(`/api/propositions/${p.id}/vote`, {
        voteIn,
        amount: voteIn === true ? Number(budget) || 0 : 0,
      });
      await window.API.refresh(["proposition", "propositions", "activities", "nav"]);
      window.AppUI?.notice(
        voteIn === true ? "Vote enregistré." :
        voteIn === false ? "Refus enregistré." :
        "Vote remis en attente."
      );
    } catch (e) {
      window.AppUI?.notice(`Erreur : ${e.message}`);
    } finally {
      setBusyVote(false);
    }
  }

  async function decide(status) {
    const msg = status === "accepted"
      ? "Valider cette proposition ? Un projet « en attente d'achat » sera créé avec les budgets votés."
      : "Rejeter cette annonce ?";
    if (!confirm(msg)) return;
    setBusyDec(true);
    try {
      const { projectId } = await window.API.patchJSON(
        `/api/propositions/${p.id}`,
        { status }
      );
      if (status === "accepted" && projectId) {
        window.AppUI?.notice("Projet créé — confirme l'achat quand la voiture est récupérée.");
        setRoute({ page: "projectDetail", id: projectId });
        return;
      }
      await window.API.refresh(["proposition", "propositions", "activities", "nav"]);
      window.AppUI?.notice("Annonce rejetée.");
    } catch (e) {
      window.AppUI?.notice(`Erreur : ${e.message}`);
    } finally {
      setBusyDec(false);
    }
  }

  async function sendComment(e) {
    e.preventDefault();
    if (!draft.trim()) return;
    setBusyMsg(true);
    try {
      await window.API.postJSON(`/api/propositions/${p.id}/comments`, { body: draft.trim() });
      setDraft("");
      await window.API.refresh(["comments", "proposition"]);
    } catch (err) {
      window.AppUI?.notice(`Erreur : ${err.message}`);
    } finally {
      setBusyMsg(false);
    }
  }

  const isDecided = p.status !== "vote";

  return (
    <>
      <Topbar crumbs={["Atelier", "Propositions", p.title]}
        actions={
          <>
            <button
              type="button"
              className="tb-btn"
              disabled={busyDec || isDecided}
              onClick={() => decide("rejected")}
            >
              <Icon name="x" size={13} /> Rejeter
            </button>
            <button
              type="button"
              className="tb-btn tb-btn-primary"
              disabled={busyDec || isDecided}
              onClick={() => decide("accepted")}
            >
              <Icon name="check" size={13} /> {isDecided ? `Statut : ${p.status}` : "Valider l'achat"}
            </button>
          </>
        } />
      <div className="content">
        <div className="content-wide">
          <button className="btn btn-ghost btn-sm" onClick={() => setRoute({ page: "propositions" })}>
            <Icon name="chev_l" size={12} /> Retour aux propositions
          </button>

          <div className="grid grid-dash" style={{ gridTemplateColumns: "1.6fr 1fr", marginTop: 14 }}>
            {/* LEFT */}
            <div className="vstack">
              <div className="card">
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", height: 320 }}>
                  <VehPlaceholder label="photo principale" />
                  <div style={{ display: "grid", gridTemplateRows: "1fr 1fr", gridTemplateColumns: "1fr 1fr", borderLeft: "1px solid var(--border)" }}>
                    {[1,2,3,4].map(i => <VehPlaceholder key={i} label={`photo ${i+1}`} />)}
                  </div>
                </div>
                <div style={{ padding: 20 }}>
                  <div className="hstack">
                    <div>
                      <div className="h1" style={{ fontSize: 20 }}>{p.title}</div>
                      <div className="muted" style={{ marginTop: 6 }}>{p.year} · {window.fmt.km(p.km)} · {p.location}</div>
                    </div>
                    <div className="grow" />
                    <Badge tone="info">{p.source}</Badge>
                  </div>
                  <div className="divider"></div>
                  <div className="grid grid-3">
                    <div>
                      <div className="tiny">Prix annoncé</div>
                      <div className="num-lg" style={{ marginTop: 4 }}>{window.fmt.eur(p.askPrice)}</div>
                    </div>
                    <div>
                      <div className="tiny">Année · KM</div>
                      <div className="num-lg" style={{ marginTop: 4 }}>{p.year} · {(p.km / 1000).toFixed(0)}k</div>
                    </div>
                    <div>
                      <div className="tiny">Posté par</div>
                      <div className="hstack" style={{ marginTop: 6 }}><Avatar id={p.postedBy} /> <span>{window.USER_BY_ID(p.postedBy)?.name || p.postedBy}</span> <span className="muted mono" style={{ fontSize: 11 }}>{p.postedAt}</span></div>
                    </div>
                  </div>
                  <div className="divider"></div>
                  <div>
                    <div className="tiny" style={{ marginBottom: 8 }}>Notes / observations</div>
                    <div style={{ color: "var(--fg-2)", lineHeight: 1.6 }}>{p.notes}</div>
                  </div>
                </div>
              </div>

              <div className="card">
                <div className="card-head">
                  <div className="card-title">Discussion</div>
                  <span className="muted mono" style={{ fontSize: 11 }}>{(window.COMMENTS || []).length} messages</span>
                </div>
                <div style={{ padding: "4px 18px 6px" }}>
                  {(window.COMMENTS || []).length === 0 && (
                    <div className="muted" style={{ padding: "12px 0", fontSize: 12 }}>Aucun message pour l'instant.</div>
                  )}
                  {(window.COMMENTS || []).map(c => (
                    <Comment key={c.id} who={c.who} time={c.time} text={c.body} />
                  ))}
                </div>
                <form onSubmit={sendComment} style={{ padding: "12px 18px", borderTop: "1px solid var(--border-soft)", display: "flex", gap: 10 }}>
                  <Avatar id={window.ME} size={28} />
                  <input
                    className="input"
                    style={{ flex: 1 }}
                    placeholder="Écrire un message…"
                    value={draft}
                    onChange={(e) => setDraft(e.target.value)}
                    disabled={busyMsg}
                  />
                  <button
                    type="submit"
                    className="btn btn-primary btn-sm"
                    disabled={busyMsg || !draft.trim()}
                  >
                    {busyMsg ? "…" : "Envoyer"}
                  </button>
                </form>
              </div>
            </div>

            {/* RIGHT */}
            <div className="vstack">
              <div className="card">
                <div className="card-head">
                  <div>
                    <div className="card-title">Vote & budget</div>
                    <div className="card-sub">Combien chacun est prêt à mettre</div>
                  </div>
                </div>
                <div style={{ padding: "8px 18px" }}>
                  {window.USERS.map(u => {
                    const v = p.votes[u.id] || { in: null, amount: 0 };
                    const ratio = totalBudget ? v.amount / totalBudget : 0;
                    return (
                      <div key={u.id} className="vote-row">
                        <div className="vote-name">
                          <Avatar id={u.id} />
                          <span>{u.name}</span>
                          {v.in === false && <Icon name="x" size={12} stroke={2} />}
                        </div>
                        {v.in === null
                          ? <div className="vote-bar-wrap" style={{ background: "transparent", border: "1px dashed var(--border-strong)" }}></div>
                          : <div className="vote-bar-wrap"><div className="vote-bar-fill" style={{ width: `${ratio * 100}%`, background: v.in ? "var(--accent)" : "var(--surface-hi)" }}></div></div>}
                        <div className="vote-amt">{v.in === null ? <span className="muted">en attente</span> : v.in === false ? <span className="muted">refus</span> : window.fmt.eur(v.amount)}</div>
                      </div>
                    );
                  })}
                </div>
                <div style={{ padding: "14px 18px", borderTop: "1px solid var(--border-soft)", background: "var(--bg-2)", borderBottomLeftRadius: "var(--r-3)", borderBottomRightRadius: "var(--r-3)" }}>
                  <div className="hstack">
                    <div>
                      <div className="tiny">Budget total réuni</div>
                      <div className="num-xl" style={{ marginTop: 4 }}>{window.fmt.eur(totalBudget)}</div>
                    </div>
                    <div className="grow" />
                    <div style={{ textAlign: "right" }}>
                      <div className="tiny">vs prix annonce</div>
                      <div className="num-lg" style={{ marginTop: 4, color: totalBudget >= p.askPrice ? "var(--pos)" : "var(--neg)" }}>
                        {totalBudget >= p.askPrice ? "+" : ""}{window.fmt.eur(totalBudget - p.askPrice)}
                      </div>
                    </div>
                  </div>
                  <div className="prog" style={{ marginTop: 12 }}>
                    <div className="prog-fill" style={{ width: Math.min(100, totalBudget / p.askPrice * 100) + "%" }}></div>
                  </div>
                </div>
              </div>

              <div className="card">
                <div className="card-head">
                  <div className="card-title">Ma proposition</div>
                </div>
                <div className="card-pad vstack">
                  <div className="hstack" style={{ gap: 8 }}>
                    <button
                      type="button"
                      className={`btn ${myVote.in === true ? "btn-primary" : ""}`}
                      style={{ flex: 1 }}
                      disabled={busyVote}
                      onClick={() => castVote(true)}
                    >
                      <Icon name="check" size={13} stroke={2} /> Je suis partant
                    </button>
                    <button
                      type="button"
                      className={`btn ${myVote.in === false ? "btn-primary" : ""}`}
                      style={{ flex: 1 }}
                      disabled={busyVote}
                      onClick={() => castVote(false)}
                    >
                      <Icon name="x" size={13} stroke={2} /> Pas pour moi
                    </button>
                  </div>
                  <div className="field">
                    <label className="field-lbl">Mon budget pour cette annonce</label>
                    <div className="input-suffix">
                      <input
                        type="number"
                        min={0}
                        className="input mono"
                        value={budget}
                        onChange={(e) => setBudget(e.target.value)}
                        onBlur={() => {
                          // Si je suis déjà "partant", on push le nouveau montant
                          if (myVote.in === true) castVote(true);
                        }}
                      />
                      <span>€</span>
                    </div>
                  </div>
                  <div className="muted" style={{ fontSize: 11.5, lineHeight: 1.5 }}>
                    Ce montant détermine ta part dans l'investissement. Tu auras la même proportion sur les bénéfices au moment de la revente.
                  </div>
                </div>
              </div>

              <div className="card">
                <div className="card-head">
                  <div className="card-title">Simulation de rentabilité</div>
                </div>
                <table className="table" style={{ fontSize: 12 }}>
                  <tbody>
                    <tr><td>Prix d'achat visé</td><td className="right num">{window.fmt.eur(p.askPrice - 300)}</td></tr>
                    <tr><td>Réparations estimées</td><td className="right num">- 450 €</td></tr>
                    <tr><td>Frais annexes (CT, mise en vente)</td><td className="right num">- 80 €</td></tr>
                    <tr><td>Prix de revente estimé</td><td className="right num">{window.fmt.eur(p.askPrice + 1900)}</td></tr>
                    <tr style={{ background: "var(--bg-2)" }}>
                      <td style={{ fontWeight: 600 }}>Marge projetée</td>
                      <td className="right num" style={{ color: "var(--pos)", fontWeight: 600 }}>+ {window.fmt.eur(1670)}</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
};

window.PAGES = window.PAGES || {};
window.PAGES.propositionDetail = PropositionDetailPage;
