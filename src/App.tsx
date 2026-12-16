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
import { navigate, pathToRoute, type AppRoute } from './lib/route'
import { ProfileForm } from './components/ProfileForm'
import { ImpactColumns } from './components/ImpactColumns'
import { Ranking } from './components/Ranking'
import { Methodo } from './components/Methodo'
import { BlankVote } from './components/BlankVote'
import { FeasibilityAnnex } from './components/FeasibilityAnnex'
import { PrioritiesPanel } from './components/PrioritiesPanel'
import { VotesPanel } from './components/VotesPanel'
import { Modal } from './components/Modal'
import { MethodePage } from './pages/MethodePage'
import { CartesBenefices } from './pages/CartesBenefices'
import type { Profile } from './types'
import './App.css'

type OpenModal =
  | 'priorities'
  | 'methodo'
  | 'feasibility'
  | 'votes'
  | 'blankVote'
  | null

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

const PROFILE_OPEN_KEY = 'pp-profile-open'

function readProfileOpen(): boolean {
  if (typeof window === 'undefined') return true
  try {
    const v = window.localStorage.getItem(PROFILE_OPEN_KEY)
    if (v === '0') return false
    if (v === '1') return true
  } catch {
    /* ignore */
  }
  return true
}

function useAppRoute(): AppRoute {
  const [route, setRoute] = useState<AppRoute>(() =>
    typeof window === 'undefined' ? 'home' : pathToRoute(window.location.pathname),
  )
  useEffect(() => {
    const sync = () => setRoute(pathToRoute(window.location.pathname))
    window.addEventListener('popstate', sync)
    return () => window.removeEventListener('popstate', sync)
  }, [])
  return route
}

export default function App() {
  const route = useAppRoute()
  const boot = initialState()
  const [profile, setProfile] = useState<Profile>(boot.profile)
  const [showAllParties, setShowAllParties] = useState(boot.showAll)
  const [copied, setCopied] = useState(false)
  const [openModal, setOpenModal] = useState<OpenModal>(null)
  const [profileOpen, setProfileOpen] = useState(readProfileOpen)

  const closeModal = useCallback(() => setOpenModal(null), [])

  const toggleProfile = useCallback(() => {
    setProfileOpen((open) => {
      const next = !open
      try {
        window.localStorage.setItem(PROFILE_OPEN_KEY, next ? '1' : '0')
      } catch {
        /* ignore */
      }
      return next
    })
  }, [])

  const impacts = useMemo(
    () => computeImpacts(profile, showAllParties),
    [profile, showAllParties],
  )
  const ranked = useMemo(() => rankParties(impacts), [impacts])

  useEffect(() => {
    if (route !== 'home') return
    const qs = profileToSearchParams(profile, showAllParties)
    const url = `${window.location.pathname}?${qs}`
    window.history.replaceState(null, '', url)
  }, [profile, showAllParties, route])

  useEffect(() => {
    const docPage = route !== 'home'
    document.body.style.overflow = docPage ? 'auto' : ''
    document.documentElement.dataset.page = route
    if (docPage) setOpenModal(null)
    return () => {
      document.body.style.overflow = ''
      delete document.documentElement.dataset.page
    }
  }, [route])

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

  if (route === 'methode') return <MethodePage />
  if (route === 'cartes') return <CartesBenefices />

  return (
    <div className="app">
      <div className="atmosphere" aria-hidden />

      <header className="hero">
        <h1>On vote pour des programmes, non ?</h1>
        <p className="lede">
          Voir comment les propositions de chaque parti toucheraient votre
          quotidien, votre futur et celui de votre entourage. Ceci n’est pas
          une consigne de vote.
        </p>
        <div className="heroActions">
          <button
            type="button"
            className="shareBtn shareBtnPrimary"
            onClick={toggleProfile}
            aria-expanded={profileOpen}
            aria-controls="profile-sidebar"
          >
            {profileOpen ? 'Masquer le profil' : 'Afficher le profil'}
          </button>
          <button
            type="button"
            className="shareBtn"
            onClick={() => setOpenModal('priorities')}
          >
            Priorités & orientations
          </button>
          <button
            type="button"
            className="shareBtn"
            onClick={() => setOpenModal('votes')}
          >
            Votes
          </button>
          <button
            type="button"
            className="shareBtn"
            onClick={() => setOpenModal('blankVote')}
          >
            Voter blanc ?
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

      <main
        className={`workspace${profileOpen ? '' : ' workspaceProfileClosed'}`}
      >
        {profileOpen ? (
          <aside className="sidebar" id="profile-sidebar">
            <ProfileForm
              profile={profile}
              onChange={setProfile}
              onCopyLink={copyLink}
              linkCopied={copied}
              onOpenPriorities={() => setOpenModal('priorities')}
            />
          </aside>
        ) : null}
        <div className="results">
          <Ranking ranked={ranked} />
          <ImpactColumns
            impacts={impacts}
            showAllParties={showAllParties}
            onToggleShowAll={() => setShowAllParties((v) => !v)}
            isRetired={profile.activity === 'retraite'}
            priorities={profile.priorities}
            profile={profile}
            onProfileChange={setProfile}
            onOpenVotes={() => setOpenModal('votes')}
          />
        </div>
      </main>

      <footer className="footer">
        <p className="footerLead">
          <strong>Disclaimer.</strong> Outil citoyen indépendant. Estimations
          simplifiées à partir de programmes — pas un avis d’imposition ni une
          projection officielle. Un parti au pouvoir peut aussi être freiné par
          l’opposition au Parlement et au Sénat. Voir{' '}
          <a
            href="/methode"
            onClick={(e) => {
              e.preventDefault()
              navigate('methode')
            }}
          >
            méthode
          </a>{' '}
          et{' '}
          <a
            href="/cartes"
            onClick={(e) => {
              e.preventDefault()
              navigate('cartes')
            }}
          >
            cartes & bénéfices
          </a>
          . Vérifiez les sources liées.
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
        title="Méthode et limites"
        onClose={closeModal}
        size="lg"
      >
        <Methodo />
      </Modal>

      <Modal
        open={openModal === 'blankVote'}
        title="Voter blanc ?"
        onClose={closeModal}
        size="lg"
      >
        <BlankVote />
      </Modal>

      <Modal
        open={openModal === 'feasibility'}
        title="Coût / faisabilité / délai"
        onClose={closeModal}
        size="lg"
        fillHeight
      >
        <FeasibilityAnnex />
      </Modal>

      <Modal
        open={openModal === 'votes'}
        title="Votes à l’Assemblée (par pôles)"
        onClose={closeModal}
        size="lg"
      >
        <VotesPanel profile={profile} impacts={impacts} />
      </Modal>
    </div>
  )
}
