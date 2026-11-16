import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useParams } from 'react-router'
import { api, ErreurApi } from '../api/rest'
import type { Replay, ResumePartie } from '../api/types'
import { Chat } from '../composants/Chat'
import { LibelleContrat } from '../composants/Symbole'
import { Tapis, type InfosPlace } from '../composants/Tapis'
import { DECOMPTES, DISTRIBUTIONS, libelleDelai, nomEquipe, TYPES_TABLE } from '../jeu/libelles'
import { rejouer, type ImageReplay, type PartieRejouee } from '../jeu/replay'
import { equipeDe, SIEGES } from '../jeu/sieges'
import { useStore } from '../store/store'
import { dateLisible, dureePartie } from '../outils/temps'

const VITESSES = [
  { libelle: 'Lent', ms: 1600 },
  { libelle: 'Normal', ms: 900 },
  { libelle: 'Rapide', ms: 350 },
]

function Resume({ partie }: { partie: ResumePartie }) {
  const equipes = [0, 1] as const
  const d = dureePartie(partie.debut, partie.fin)
  return (
    <section className="carte-panneau">
      <div className="titre-page">
        <h1>Partie {TYPES_TABLE[partie.type].toLowerCase()}</h1>
        <span className={`badge badge--${partie.statut}`}>
          {partie.statut === 'terminee' ? 'Terminée' : partie.statut === 'annulee' ? 'Annulée' : 'En cours'}
        </span>
      </div>
      <p className="discret">
        {dateLisible(partie.debut)}
        {d && ` · ${d}`} · {partie.options.regles.objectif} points · {DECOMPTES[partie.options.regles.decompte]} ·{' '}
        {DISTRIBUTIONS[partie.options.regles.distribution].toLowerCase()} · {libelleDelai(partie.options.delai_action)}
        {partie.cause === 'forfait' && ' · terminée par forfait'}
      </p>
      <div className="resume__equipes">
        {equipes.map((e) => (
          <div key={e} className={`resume__equipe place--equipe-${e === 0 ? 'a' : 'b'} ${partie.equipe_gagnante === e ? 'resume__equipe--gagnante' : ''}`}>
            <h3>
              {nomEquipe(e)} {partie.equipe_gagnante === e && '🏆'}
              {partie.scores && <span className="resume__score">{partie.scores[e]}</span>}
            </h3>
            {partie.participants
              .filter((p) => equipeDe(p.siege) === e)
              .map((p) => (
                <div key={p.siege} className="resume__joueur">
                  {p.joueur ? <Link to={`/profil/${p.joueur}`}>{p.pseudo}</Link> : <span>{p.pseudo} 🤖</span>}
                  {p.abandon && <span className="badge badge--abandon">Abandon</span>}
                  {p.elo_avant !== undefined && p.elo_apres !== undefined && (
                    <span className="discret">
                      {p.elo_avant} → {p.elo_apres}{' '}
                      <span className={p.elo_apres >= p.elo_avant ? 'positif' : 'negatif'}>
                        ({p.elo_apres - p.elo_avant >= 0 ? '+' : ''}
                        {p.elo_apres - p.elo_avant})
                      </span>
                    </span>
                  )}
                </div>
              ))}
          </div>
        ))}
      </div>
    </section>
  )
}

function places(partie: PartieRejouee, image: ImageReplay): InfosPlace[] {
  return SIEGES.map((s) => {
    const siege = partie.sieges[s]
    return {
      pseudo: siege?.joueur?.pseudo ?? 'Bot',
      bot: siege?.bot ?? false,
      statut: image.abandons.includes(s) ? 'abandon' : undefined,
      donneur: image.donneur === s,
      preneur: image.phase !== 'encheres' && image.contrat !== undefined && image.preneur === s,
      aLaMain: image.tour === s,
      enchere: image.phase === 'encheres' ? image.encheres.findLast((e) => e.siege === s) : undefined,
      belote: image.belote?.siege === s ? image.belote.annonce : undefined,
      main: image.mains[s],
    }
  })
}

function Lecteur({ replay, perspective }: { replay: Replay; perspective: number }) {
  const partie = useMemo(() => rejouer(replay.evenements), [replay])
  const [index, setIndex] = useState(0)
  const [lecture, setLecture] = useState(false)
  const [vitesse, setVitesse] = useState(1)
  const [bas, setBas] = useState(perspective)
  const journal = useRef<HTMLOListElement>(null)
  const basculer = useRef(() => {})
  const dernier = partie.images.length - 1
  const image = partie.images[Math.min(index, dernier)]

  const enLecture = lecture && index < dernier

  useEffect(() => {
    if (!enLecture) return
    const id = setTimeout(() => setIndex((i) => i + 1), VITESSES[vitesse]!.ms)
    return () => clearTimeout(id)
  }, [enLecture, index, vitesse])

  const basculerLecture = () => {
    if (enLecture) {
      setLecture(false)
      return
    }
    if (index >= dernier) setIndex(0)
    setLecture(true)
  }

  useEffect(() => {
    journal.current?.querySelector('.journal__actuel')?.scrollIntoView({ block: 'nearest' })
  }, [index])

  useEffect(() => {
    const touche = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLSelectElement) return
      if (e.key === 'ArrowRight') setIndex((i) => Math.min(dernier, i + 1))
      else if (e.key === 'ArrowLeft') setIndex((i) => Math.max(0, i - 1))
      else if (e.key === ' ') {
        e.preventDefault()
        basculer.current()
      }
    }
    window.addEventListener('keydown', touche)
    return () => window.removeEventListener('keydown', touche)
  }, [dernier])

  useEffect(() => {
    basculer.current = basculerLecture
  })

  if (!image) return <p className="discret">Ce journal est vide.</p>

  const meneCourante = partie.debutsMenes.filter((d) => d.index <= index).pop()
  const chat = partie.chat.filter((c) => c.seq <= image.seq)
  const annonce = image.contrat ? (
    <>
      <LibelleContrat contrat={image.contrat} multiplicateur={image.multiplicateur} />{' '}
      <span className="discret">par {partie.sieges[image.preneur ?? 0]?.joueur?.pseudo ?? 'Bot'}</span>
    </>
  ) : undefined

  return (
    <div className="replay">
      <div className="replay__principal">
        <div className="replay__description">{image.description}</div>
        <Tapis bas={bas} places={places(partie, image)} pli={image.pli} gagnantPli={image.gagnantPli} annonce={annonce} />
        <div className="replay__controles">
          <button type="button" className="bouton bouton--secondaire bouton--petit" onClick={() => setIndex(0)} aria-label="Début">
            ⏮
          </button>
          <button
            type="button"
            className="bouton bouton--secondaire bouton--petit"
            onClick={() => setIndex(Math.max(0, (partie.debutsMenes.filter((d) => d.index < index).pop()?.index ?? 0)))}
            aria-label="Mène précédente"
          >
            ⏪
          </button>
          <button type="button" className="bouton bouton--secondaire bouton--petit" onClick={() => setIndex((i) => Math.max(0, i - 1))} aria-label="Coup précédent">
            ◀
          </button>
          <button type="button" className="bouton bouton--petit" onClick={basculerLecture}>
            {enLecture ? '⏸ Pause' : '▶ Lecture'}
          </button>
          <button type="button" className="bouton bouton--secondaire bouton--petit" onClick={() => setIndex((i) => Math.min(dernier, i + 1))} aria-label="Coup suivant">
            ▶
          </button>
          <button
            type="button"
            className="bouton bouton--secondaire bouton--petit"
            onClick={() => setIndex(partie.debutsMenes.find((d) => d.index > index)?.index ?? dernier)}
            aria-label="Mène suivante"
          >
            ⏩
          </button>
          <button type="button" className="bouton bouton--secondaire bouton--petit" onClick={() => setIndex(dernier)} aria-label="Fin">
            ⏭
          </button>
          <input
            type="range"
            min={0}
            max={dernier}
            value={index}
            onChange={(e) => setIndex(Number(e.target.value))}
            aria-label="Position dans la partie"
            className="replay__curseur"
          />
          <select value={vitesse} onChange={(e) => setVitesse(Number(e.target.value))} aria-label="Vitesse">
            {VITESSES.map((v, i) => (
              <option key={v.libelle} value={i}>
                {v.libelle}
              </option>
            ))}
          </select>
          <select value={bas} onChange={(e) => setBas(Number(e.target.value))} aria-label="Point de vue">
            {SIEGES.map((s) => (
              <option key={s} value={s}>
                Vu par {partie.sieges[s]?.joueur?.pseudo ?? `le bot ${s + 1}`}
              </option>
            ))}
          </select>
        </div>
      </div>
      <aside className="replay__cote">
        <section className="panneau">
          <div className="scores__totaux scores__totaux--compact">
            <div className="scores__equipe scores__equipe--a">
              <span className="scores__nom">Équipe A</span>
              <span className="scores__valeur">{image.scores[0]}</span>
            </div>
            <div className="scores__equipe scores__equipe--b">
              <span className="scores__nom">Équipe B</span>
              <span className="scores__valeur">{image.scores[1]}</span>
            </div>
          </div>
          {meneCourante && (
            <p className="discret centre">
              Mène {meneCourante.mene} · plis {image.plisGagnes[0]} – {image.plisGagnes[1]}
            </p>
          )}
          <label className="champ">
            <span>Aller à la mène</span>
            <select value={meneCourante?.index ?? 0} onChange={(e) => setIndex(Number(e.target.value))}>
              <option value={0}>Début de la partie</option>
              {partie.debutsMenes.map((d) => (
                <option key={d.index} value={d.index}>
                  Mène {d.mene}
                </option>
              ))}
            </select>
          </label>
        </section>
        <section className="panneau">
          <h3 className="panneau__titre">Journal</h3>
          <ol className="journal" ref={journal}>
            {partie.images.map((im, i) => (
              <li key={im.seq} className={i === index ? 'journal__actuel' : i > index ? 'journal__futur' : ''}>
                <button type="button" onClick={() => setIndex(i)}>
                  {im.description}
                </button>
              </li>
            ))}
          </ol>
        </section>
        {partie.chat.length > 0 && <Chat messages={chat} libre={false} />}
      </aside>
    </div>
  )
}

export function Partie() {
  const { id = '' } = useParams()
  const moi = useStore((s) => s.moi)
  const [resume, setResume] = useState<ResumePartie>()
  const [replay, setReplay] = useState<Replay>()
  const [erreur, setErreur] = useState<string>()
  const [erreurReplay, setErreurReplay] = useState<string>()

  useEffect(() => {
    let actif = true
    api.partie(id).then(
      (p) => {
        if (!actif) return
        setResume(p)
        if (p.statut === 'en_cours') {
          setErreurReplay('Le replay sera disponible à la fin de la partie.')
          return
        }
        api.replay(id).then(
          (r) => actif && setReplay(r),
          (e) =>
            actif &&
            setErreurReplay(
              e instanceof ErreurApi && e.statut === 403
                ? 'Le replay d’une partie privée est réservé à ses joueurs.'
                : (e as Error).message,
            ),
        )
      },
      (e) => actif && setErreur(e instanceof ErreurApi && e.statut === 404 ? 'Cette partie n’existe pas.' : (e as Error).message),
    )
    return () => {
      actif = false
    }
  }, [id, moi?.id])

  if (erreur) return <div className="page page--etroite centre"><p className="erreur">{erreur}</p></div>
  if (!resume) return <div className="page centre discret">Chargement…</div>

  const perspective = resume.participants.find((p) => p.joueur === moi?.id)?.siege ?? 0
  return (
    <div className="page page--large">
      <Resume partie={resume} />
      {erreurReplay && <p className="alerte">{erreurReplay}</p>}
      {replay && <Lecteur replay={replay} perspective={perspective} />}
    </div>
  )
}
