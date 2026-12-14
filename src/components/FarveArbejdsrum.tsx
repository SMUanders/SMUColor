import { useCallback, useEffect, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { Check, Layers, Pencil, Plus, Printer, Save, Trash2 } from 'lucide-react'
import { getStore } from '../data'
import { useAuth } from '../context/AuthContext'
import type { CreatePrintopskriftInput, FarveValg, Printopskrift, PrintopskriftView, RelationView, VerificationHistory } from '../lib/types'
import { Swatch } from './Swatch'
import { StatusBadge } from './StatusBadge'
import { FarveValgRow } from './FarveValgRow'
import { FarveValgtKort } from './FarveValgtKort'
import { PrintopskriftRow } from './PrintopskriftSektion'
import { FarveVaelger } from './FarveVaelger'
import { OpskriftForm } from './OpskriftForm'
import { OpskriftIndhold } from './OpskriftIndhold'
import { Drawer } from './Drawer'
import { farveHref } from '../lib/nav'
import { gemTekster, kanFjernes } from '../lib/status'
import { EmptyState, SectionTitle, Spinner } from './common'

/**
 * Farvens arbejdsrum (V1.5 Fase 3): farvematches + printopskrifter samlet, med
 * opret/åbn/rediger i drawers. Drawers styres via URL-params (?ny= / ?opskrift=
 * / &rediger=1), så direkte links og browserens tilbage-knap virker. Den aktive
 * farve er altid tydelig; eksisterende sider/flows og pilotdata bevares.
 */
export function FarveArbejdsrum({ farve, canEdit, canMatch }: { farve: FarveValg; canEdit: boolean; canMatch?: boolean }) {
  const kanMatche = canMatch ?? canEdit
  const store = getStore()
  const navigate = useNavigate()
  const [sp, setSp] = useSearchParams()
  const [relations, setRelations] = useState<RelationView[] | null>(null)
  const [opskrifter, setOpskrifter] = useState<Printopskrift[] | null>(null)
  const [refreshKey, setRefreshKey] = useState(0)

  useEffect(() => {
    let aktiv = true
    setRelations(null)
    setOpskrifter(null)
    store.getRelationsForColor(farve.kind, farve.refId).then((r) => aktiv && setRelations(r))
    store.getPrintopskrifterForColor(farve.kind, farve.refId).then((o) => aktiv && setOpskrifter(o))
    return () => {
      aktiv = false
    }
  }, [store, farve.kind, farve.refId, refreshKey])

  const ny = sp.get('ny') // 'match' | 'opskrift'
  const opskriftId = sp.get('opskrift')
  const rediger = sp.get('rediger') === '1'

  const openParams = useCallback((next: Record<string, string>) => setSp(next), [setSp])
  const closeDrawer = useCallback(() => setSp({}, { replace: true }), [setSp])
  const efterAendring = useCallback(() => {
    setRefreshKey((k) => k + 1)
    setSp({}, { replace: true })
  }, [setSp])

  // Fjern farvematch (alt undtagen afviste; verificerede kun redaktør+ — DB håndhæver det også).
  const { user } = useAuth()
  const [fjernId, setFjernId] = useState<string | null>(null)
  const [fjerner, setFjerner] = useState(false)
  const [fjernFejl, setFjernFejl] = useState<string | null>(null)
  async function fjern(id: string) {
    if (!user) return
    setFjerner(true)
    setFjernFejl(null)
    try {
      await store.fjernRelation(id, user)
      setFjernId(null)
      setRefreshKey((k) => k + 1)
    } catch (e) {
      setFjernFejl(e instanceof Error ? e.message : 'Kunne ikke fjerne farvematchet.')
    } finally {
      setFjerner(false)
    }
  }

  return (
    <>
      {/* Farvematches */}
      <div style={{ marginTop: 28 }}>
        <SectionTitle
          right={
            kanMatche ? (
              <button onClick={() => openParams({ ny: 'match' })} className="smu-btn-primary" style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 13, padding: '8px 14px' }}>
                <Plus size={15} /> Opret farvematch
              </button>
            ) : undefined
          }
        >
          Farvematches
        </SectionTitle>
        {relations === null ? (
          <Spinner />
        ) : relations.length === 0 ? (
          <EmptyState icon={Layers} title="Ingen farvematches endnu">
            {kanMatche ? 'Match denne farve med en folie eller en anden farve for at begynde.' : 'En redaktør kan oprette et farvematch.'}
          </EmptyState>
        ) : (
          <>
            {fjernFejl && <div style={{ background: 'var(--color-red-soft)', color: 'var(--color-red-deep)', borderRadius: 8, padding: '10px 12px', fontSize: 13, fontWeight: 700, marginBottom: 10 }}>{fjernFejl}</div>}
            <div className="smu-card" style={{ overflow: 'hidden' }}>
              {relations.map((r, i) => {
                const href = farveHref(r.modpart)
                const bekraefter = fjernId === r.id
                return (
                  <FarveValgRow
                    key={r.id}
                    valg={r.modpart}
                    border={i > 0}
                    onClick={href && !bekraefter ? () => navigate(href) : undefined}
                    right={
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }} onClick={(e) => e.stopPropagation()}>
                        {bekraefter ? (
                          <>
                            <span style={{ fontSize: 13, fontWeight: 700 }}>Fjern farvematch?</span>
                            <button
                              onClick={() => fjern(r.id)}
                              disabled={fjerner}
                              className="smu-btn-secondary"
                              style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 13, padding: '6px 10px', color: 'var(--color-red-deep)' }}
                            >
                              <Trash2 size={14} /> {fjerner ? 'Fjerner…' : 'Fjern'}
                            </button>
                            <button onClick={() => setFjernId(null)} disabled={fjerner} className="smu-btn-ghost">
                              Annuller
                            </button>
                          </>
                        ) : (
                          <>
                            <StatusBadge status={r.status} />
                            {canEdit && kanFjernes(r.status, Boolean(user?.erRedaktoer)) && (
                              <button
                                onClick={() => {
                                  setFjernFejl(null)
                                  setFjernId(r.id)
                                }}
                                className="smu-btn-ghost"
                                title="Fjern farvematch"
                                aria-label={`Fjern farvematch med ${r.modpart.titel}`}
                                style={{ display: 'inline-flex', alignItems: 'center', color: 'var(--color-text-muted)', padding: 6 }}
                              >
                                <Trash2 size={16} />
                              </button>
                            )}
                          </>
                        )}
                      </div>
                    }
                  />
                )
              })}
            </div>
          </>
        )}
      </div>

      {/* Printopskrifter */}
      <div style={{ marginTop: 28 }}>
        <SectionTitle
          right={
            canEdit ? (
              <button onClick={() => openParams({ ny: 'opskrift' })} className="smu-btn-secondary" style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 13, padding: '8px 14px' }}>
                <Plus size={15} /> Opret printopskrift
              </button>
            ) : undefined
          }
        >
          Printopskrifter · Canon Colorado
        </SectionTitle>
        {opskrifter === null ? (
          <Spinner />
        ) : opskrifter.length === 0 ? (
          <EmptyState icon={Printer} title="Ingen printopskrifter endnu">
            {canEdit ? 'Registrér hvordan vi rammer denne farve på Canon Colorado.' : 'En redaktør kan oprette en printopskrift.'}
          </EmptyState>
        ) : (
          <div className="smu-card" style={{ overflow: 'hidden' }}>
            {opskrifter.map((o, i) => (
              <PrintopskriftRow key={o.id} o={o} border={i > 0} onClick={() => openParams({ opskrift: o.id })} />
            ))}
          </div>
        )}
      </div>

      {/* ── Drawers ──────────────────────────────────────────────────── */}
      {/* Skufferne kan også åbnes via URL (?ny=…); de vises kun for den, der må gemme. */}
      <Drawer open={ny === 'match' && kanMatche} title="Opret farvematch" onClose={closeDrawer}>
        <MatchDrawer fra={farve} onDone={efterAendring} />
      </Drawer>

      <Drawer open={ny === 'opskrift' && canEdit} title="Opret printopskrift" onClose={closeDrawer}>
        <OpretOpskriftDrawer farve={farve} onDone={efterAendring} />
      </Drawer>

      <Drawer open={Boolean(opskriftId)} title={rediger ? 'Rediger printopskrift' : 'Printopskrift'} onClose={closeDrawer}>
        {opskriftId && (
          <OpskriftDrawer
            id={opskriftId}
            rediger={rediger}
            canEdit={canEdit}
            onRediger={() => openParams({ opskrift: opskriftId, rediger: '1' })}
            onGemt={() => {
              setRefreshKey((k) => k + 1)
              setSp({ opskrift: opskriftId }, { replace: true })
            }}
            onAabnFarve={(href) => {
              closeDrawer()
              navigate(href)
            }}
          />
        )}
      </Drawer>
    </>
  )
}

// ── Opret farvematch ──────────────────────────────────────────────────────
function MatchDrawer({ fra, onDone }: { fra: FarveValg; onDone: () => void }) {
  const store = getStore()
  const { user } = useAuth()
  const [til, setTil] = useState<FarveValg | null>(null)
  const [note, setNote] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const klar = Boolean(til && !(til.kind === fra.kind && til.refId === fra.refId))
  const tekst = gemTekster(Boolean(user?.erRedaktoer), 'farvematch')

  async function gem() {
    if (!til || !user) return
    setSaving(true)
    setError(null)
    try {
      await store.createRelationMellem({ kind: fra.kind, refId: fra.refId }, { kind: til.kind, refId: til.refId }, note.trim() || null, user)
      onDone()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Kunne ikke gemme farvematchet.')
      setSaving(false)
    }
  }

  return (
    <div>
      {error && <div style={{ background: 'var(--color-red-soft)', color: 'var(--color-red-deep)', borderRadius: 8, padding: '10px 12px', fontSize: 13, fontWeight: 700, marginBottom: 14 }}>{error}</div>}

      <SectionTitle>1 · Denne farve</SectionTitle>
      <FarveValgtKort valg={fra} />

      <div style={{ marginTop: 18 }}>
        <SectionTitle>2 · Match med</SectionTitle>
        {til ? <FarveValgtKort valg={til} onRyd={() => setTil(null)} /> : <FarveVaelger onPick={setTil} />}
      </div>

      <div style={{ marginTop: 18 }}>
        <SectionTitle>3 · Note (valgfri)</SectionTitle>
        <textarea className="smu-input" value={note} onChange={(e) => setNote(e.target.value)} placeholder="Fri note om farvematchet…" />
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginTop: 20 }}>
        <button className="smu-btn-primary" onClick={gem} disabled={!klar || saving} style={{ display: 'inline-flex', alignItems: 'center', gap: 7 }}>
          <Save size={16} /> {saving ? 'Gemmer…' : tekst.knap}
        </button>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 12.5, fontWeight: 700, color: 'var(--color-text-muted)' }}>
          <Check size={14} /> {tekst.note}
        </span>
      </div>
    </div>
  )
}

// ── Opret printopskrift ───────────────────────────────────────────────────
function OpretOpskriftDrawer({ farve, onDone }: { farve: FarveValg; onDone: () => void }) {
  const store = getStore()
  const { user } = useAuth()
  const tekst = gemTekster(Boolean(user?.erRedaktoer), 'printopskrift')
  async function gem(input: CreatePrintopskriftInput) {
    if (!user) return
    await store.createPrintopskrift({ kind: farve.kind, refId: farve.refId }, input, user)
    onDone()
  }
  return (
    <OpskriftForm
      maalfarve={farve}
      submitLabel={tekst.knap}
      savingLabel="Gemmer…"
      statusNote={tekst.note}
      onSubmit={gem}
    />
  )
}

// ── Åbn / rediger printopskrift ───────────────────────────────────────────
function OpskriftDrawer({
  id,
  rediger,
  canEdit,
  onRediger,
  onGemt,
  onAabnFarve,
}: {
  id: string
  rediger: boolean
  canEdit: boolean
  onRediger: () => void
  onGemt: () => void
  onAabnFarve: (href: string) => void
}) {
  const store = getStore()
  const { user } = useAuth()
  const [view, setView] = useState<PrintopskriftView | null | undefined>(undefined)
  const [history, setHistory] = useState<VerificationHistory[]>([])

  useEffect(() => {
    let aktiv = true
    setView(undefined)
    setHistory([])
    store.getPrintopskrift(id).then((v) => aktiv && setView(v))
    store.getPrintopskriftHistorik(id).then((h) => aktiv && setHistory(h))
    return () => {
      aktiv = false
    }
  }, [store, id, rediger])

  if (view === undefined) return <Spinner label="Indlæser printopskrift…" />
  if (view === null) return <div style={{ fontSize: 14, fontWeight: 700 }}>Printopskriften blev ikke fundet.</div>

  const o = view.opskrift
  const farveUrl = farveHref(view.maalfarve)

  async function gem(input: CreatePrintopskriftInput) {
    if (!user) return
    await store.updatePrintopskrift(id, input, user)
    onGemt()
  }

  if (rediger) {
    return (
      <OpskriftForm
        maalfarve={view.maalfarve}
        initial={{
          medie: o.medie, laminat: o.laminat, profil_quickset: o.profil_quickset,
          printer: o.printer, onyx_printer_id: o.onyx_printer_id,
          media_group: o.media_group, onyx_media_group_id: o.onyx_media_group_id,
          media_name: o.media_name, onyx_media_id: o.onyx_media_id,
          printmode: o.printmode, onyx_printmode_id: o.onyx_printmode_id,
          color_management: o.color_management, onyx_color_management_id: o.onyx_color_management_id,
          cmyk_c: o.cmyk_c, cmyk_m: o.cmyk_m, cmyk_y: o.cmyk_y, cmyk_k: o.cmyk_k,
          spot1: o.kanalvaerdier?.Spot1 ?? null, spot2: o.kanalvaerdier?.Spot2 ?? null,
          outputopskrift: o.outputopskrift, note: o.note,
        }}
        submitLabel="Gem ændringer"
        savingLabel="Gemmer…"
        onSubmit={gem}
      />
    )
  }

  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 14, flexWrap: 'wrap' }}>
        <StatusBadge status={o.status} />
        {canEdit && (
          <button onClick={onRediger} className="smu-btn-secondary" style={{ marginLeft: 'auto', display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 13 }}>
            <Pencil size={14} /> Rediger
          </button>
        )}
      </div>

      {/* Hvilken farve opskriften tilhører */}
      <div
        className={farveUrl ? 'smu-card smu-clickable' : 'smu-card'}
        onClick={farveUrl ? () => onAabnFarve(farveUrl) : undefined}
        style={{ display: 'flex', alignItems: 'center', gap: 12, padding: 14, marginBottom: 14, cursor: farveUrl ? 'pointer' : 'default' }}
      >
        <Swatch hex={view.maalfarve.hex} size={44} />
        <div>
          <div style={{ fontSize: 11, fontWeight: 800, textTransform: 'uppercase', letterSpacing: 0.4, color: 'var(--color-text-muted)' }}>Målfarve</div>
          <div style={{ fontWeight: 800, fontSize: 16 }}>{view.maalfarve.titel}</div>
        </div>
      </div>

      <OpskriftIndhold view={view} history={history} />
    </div>
  )
}
