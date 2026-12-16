import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  computeImpacts,
  defaultProfile,
  rankParties,
} from './lib/applyProgramme'
import {
  profileFromSearchParams,
  profileToSearchParams,
} from './lib/profileUrl'
import { ProfileForm } from './components/ProfileForm'
import { ImpactColumns } from './components/ImpactColumns'
import { Ranking } from './components/Ranking'
import { Methodo } from './components/Methodo'
import { FeasibilityAnnex } from './components/FeasibilityAnnex'
import { PrioritiesPanel } from './components/PrioritiesPanel'
import { Modal } from './components/Modal'
import type { Profile } from './types'
import './App.css'

type OpenModal = 'priorities' | 'methodo' | 'feasibility' | null

function initialState(): { profile: Profile; showAll: boolean } {
  if (typeof window === 'undefined') {
    return { profile: defaultProfile(), showAll: false }
  }
  return (
    profileFromSearchParams(window.location.search) ?? {
      profile: defaultProfile(),
      showAll: false,
    }
  )
}

export default function App() {
  const boot = initialState()
  const [profile, setProfile] = useState<Profile>(boot.profile)
  const [showAllParties, setShowAllParties] = useState(boot.showAll)
  const [copied, setCopied] = useState(false)
  const [openModal, setOpenModal] = useState<OpenModal>(null)

  const closeModal = useCallback(() => setOpenModal(null), [])

  const impacts = useMemo(
    () => computeImpacts(profile, showAllParties),
    [profile, showAllParties],
  )
  const ranked = useMemo(() => rankParties(impacts), [impacts])

  useEffect(() => {
    const qs = profileToSearchParams(profile, showAllParties)
    const url = `${window.location.pathname}?${qs}`
    window.history.replaceState(null, '', url)
  }, [profile, showAllParties])

  async function copyLink() {
    const url = window.location.href
    try {
      await navigator.clipboard.writeText(url)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 2000)
    } catch {
      setCopied(false)
    }
  }

  return (
    <div className="app">
      <div className="atmosphere" aria-hidden />

      <header className="hero">
        <h1>On vote pour des programmes, surtout</h1>
        <p className="lede">
          Voir comment les propositions de chaque parti toucheraient votre
          quotidien, votre futur et celui de votre entourage. Ceci n’est pas
          une consigne de vote.
        </p>
        <div className="heroActions">
          <button
            type="button"
            className="shareBtn shareBtnPrimary"
            onClick={() => setOpenModal('priorities')}
          >
            Priorités & orientations
          </button>
          <button
            type="button"
            className="shareBtn"
            onClick={() => setOpenModal('methodo')}
          >
            Méthode & limites
          </button>
          <button
            type="button"
            className="shareBtn"
            onClick={() => setOpenModal('feasibility')}
          >
            Coût / faisabilité
          </button>
        </div>
      </header>

      <main className="workspace">
        <aside className="sidebar">
          <ProfileForm
            profile={profile}
            onChange={setProfile}
            onCopyLink={copyLink}
            linkCopied={copied}
          />
        </aside>
        <div className="results">
          <Ranking ranked={ranked} />
          <ImpactColumns
            impacts={impacts}
            showAllParties={showAllParties}
            onToggleShowAll={() => setShowAllParties((v) => !v)}
            isRetired={profile.activity === 'retraite'}
            priorities={profile.priorities}
          />
        </div>
      </main>

      <footer className="footer">
        <p className="footerLead">
          <strong>Disclaimer.</strong> Outil citoyen indépendant. Estimations
          déterministes à partir de programmes et d’un modèle fiscal simplifié —
          pas un avis d’imposition ni une projection officielle. Votes =
          sélection de scrutins (ligne de groupe). Panier soins et climat =
          ordres de grandeur pédagogiques. Vérifiez les sources liées.
        </p>
      </footer>

      <Modal
        open={openModal === 'priorities'}
        title="Priorités & orientations"
        onClose={closeModal}
        size="lg"
      >
        <PrioritiesPanel profile={profile} onChange={setProfile} />
      </Modal>

      <Modal
        open={openModal === 'methodo'}
        title="Méthode, indice et limites"
        onClose={closeModal}
        size="lg"
      >
        <Methodo />
      </Modal>

      <Modal
        open={openModal === 'feasibility'}
        title="Coût / faisabilité / délai"
        onClose={closeModal}
        size="lg"
      >
        <FeasibilityAnnex />
      </Modal>
    </div>
  )
}
