import type {
  ActivityStatus,
  EducationLevel,
  Gender,
  PatrimoineTier,
  PenibiliteLevel,
  Profile,
  ProprieteStatus,
  DiscriminationExperience,
  Religion,
  ResidenceTerritory,
} from '../types'
import { listProfessions, penibiliteLabel, resolvePenibilite } from '../lib/penibilite'
import styles from './ProfileForm.module.css'

interface Props {
  profile: Profile
  onChange: (next: Profile) => void
  onCopyLink?: () => void
  linkCopied?: boolean
  onOpenPriorities?: () => void
}

const genders: { value: Gender; label: string }[] = [
  { value: 'femme', label: 'Femme' },
  { value: 'homme', label: 'Homme' },
  { value: 'autre', label: 'Autre' },
  { value: 'nsp', label: 'Préfère ne pas dire' },
]

const educations: { value: EducationLevel; label: string }[] = [
  { value: 'sans_diplome', label: 'Sans diplôme' },
  { value: 'cap_bep', label: 'CAP / BEP' },
  { value: 'bac', label: 'Bac' },
  { value: 'bac_2', label: 'Bac+2' },
  { value: 'bac_3_plus', label: 'Bac+3 et plus' },
]

const activities: { value: ActivityStatus; label: string }[] = [
  { value: 'actif', label: 'En activité' },
  { value: 'retraite', label: 'À la retraite' },
  { value: 'sans_activite', label: 'Sans activité' },
  { value: 'etudiant', label: 'Étudiant·e' },
]

const penibiliteOptions: { value: '' | PenibiliteLevel; label: string }[] = [
  { value: '', label: 'Automatique (selon métier)' },
  { value: 'aucune', label: 'Aucune / faible' },
  { value: 'moderee', label: 'Modérée' },
  { value: 'forte', label: 'Forte' },
]

const patrimoines: { value: PatrimoineTier; label: string }[] = [
  { value: 'aucun', label: 'Aucun / négligeable' },
  { value: 'faible', label: 'Faible (< 100 k€)' },
  { value: 'moyen', label: 'Moyen (100–500 k€)' },
  { value: 'eleve', label: 'Élevé (500 k€–2 M€)' },
  { value: 'tres_eleve', label: 'Très élevé (> 2 M€)' },
]

const proprietes: { value: ProprieteStatus; label: string }[] = [
  { value: 'locataire', label: 'Locataire' },
  { value: 'proprio_rp', label: 'Propriétaire (résidence principale)' },
  { value: 'proprio_plus', label: 'Propriétaire + autres biens' },
]

const residences: { value: ResidenceTerritory; label: string }[] = [
  { value: 'hexagone', label: 'Hexagone' },
  { value: 'outre_mer', label: 'Outre-mer' },
]

const religions: { value: Religion; label: string }[] = [
  { value: 'nsp', label: 'Préfère ne pas dire' },
  { value: 'aucune', label: 'Sans religion' },
  { value: 'catholique', label: 'Catholique' },
  { value: 'protestant', label: 'Protestant·e' },
  { value: 'musulman', label: 'Musulman·e' },
  { value: 'juif', label: 'Juif·ve' },
  { value: 'autre', label: 'Autre' },
]

const discriminationExperiences: {
  value: DiscriminationExperience
  label: string
}[] = [
  { value: 'nsp', label: 'Préfère ne pas dire' },
  { value: 'oui', label: 'Oui' },
  { value: 'non', label: 'Non' },
]

export function ProfileForm({
  profile,
  onChange,
  onCopyLink,
  linkCopied = false,
  onOpenPriorities,
}: Props) {
  const professions = listProfessions()
  const resolvedPenibilite = resolvePenibilite(profile)
  const showWorkFields =
    profile.activity === 'actif' || profile.activity === 'retraite'
  const showJob = profile.activity === 'actif'

  function patch(partial: Partial<Profile>) {
    onChange({ ...profile, ...partial })
  }

  function patchFamily(partial: Partial<Profile['family']>) {
    onChange({ ...profile, family: { ...profile.family, ...partial } })
  }

  return (
    <form className={styles.form} onSubmit={(e) => e.preventDefault()}>
      <header className={styles.header}>
        <h2>Profil</h2>
        <p className={styles.hint}>
          Démarrage sur un <strong>profil type</strong> (INSEE + priorités
          Eurobaromètre). Rien n’est envoyé à un serveur.
        </p>
        {onCopyLink ? (
          <button type="button" className={styles.copyBtn} onClick={onCopyLink}>
            {linkCopied ? 'Lien copié' : 'Copier le lien du profil'}
          </button>
        ) : null}
      </header>

      <section className={styles.section} aria-labelledby="profile-identite">
        <h3 id="profile-identite" className={styles.sectionTitle}>
          Identité
        </h3>
        <label>
          Genre
          <select
            value={profile.gender}
            onChange={(e) => patch({ gender: e.target.value as Gender })}
          >
            {genders.map((g) => (
              <option key={g.value} value={g.value}>
                {g.label}
              </option>
            ))}
          </select>
        </label>
        <label>
          Âge
          <input
            type="number"
            min={16}
            max={100}
            value={profile.age}
            onChange={(e) => patch({ age: Number(e.target.value) || 0 })}
          />
        </label>
        <label>
          Niveau d’études
          <select
            value={profile.education}
            onChange={(e) => patch({ education: e.target.value as EducationLevel })}
          >
            {educations.map((ed) => (
              <option key={ed.value} value={ed.value}>
                {ed.label}
              </option>
            ))}
          </select>
        </label>
        <label>
          Lieu de résidence
          <select
            value={profile.residence ?? 'hexagone'}
            onChange={(e) =>
              patch({ residence: e.target.value as ResidenceTerritory })
            }
          >
            {residences.map((r) => (
              <option key={r.value} value={r.value}>
                {r.label}
              </option>
            ))}
          </select>
        </label>
        <label>
          Religion / conviction
          <select
            value={profile.religion ?? 'nsp'}
            onChange={(e) => patch({ religion: e.target.value as Religion })}
          >
            {religions.map((r) => (
              <option key={r.value} value={r.value}>
                {r.label}
              </option>
            ))}
          </select>
        </label>
        <label>
          Vous êtes-vous déjà senti·e discriminé·e en raison de votre origine
          ou apparence&nbsp;?
          <select
            value={profile.discriminationExperience ?? 'nsp'}
            onChange={(e) =>
              patch({
                discriminationExperience: e.target
                  .value as DiscriminationExperience,
              })
            }
          >
            {discriminationExperiences.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </label>
      </section>

      <section className={styles.section} aria-labelledby="profile-activite">
        <h3 id="profile-activite" className={styles.sectionTitle}>
          Activité
        </h3>
        <label>
          Situation
          <select
            value={profile.activity}
            onChange={(e) =>
              patch({ activity: e.target.value as ActivityStatus })
            }
          >
            {activities.map((a) => (
              <option key={a.value} value={a.value}>
                {a.label}
              </option>
            ))}
          </select>
        </label>

        {showJob && (
          <label>
            Profession
            <select
              value={profile.professionId ?? ''}
              onChange={(e) =>
                patch({
                  professionId: e.target.value || null,
                  penibiliteOverride: null,
                })
              }
            >
              <option value="">— Non renseignée —</option>
              {professions.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.label}
                </option>
              ))}
            </select>
          </label>
        )}

        {showWorkFields && (
          <>
            <label>
              {profile.activity === 'retraite'
                ? 'Années travaillées (carrière)'
                : 'Durée travaillée (années)'}
              <input
                type="number"
                min={0}
                max={55}
                value={profile.yearsWorked ?? ''}
                placeholder="ex. 15"
                onChange={(e) =>
                  patch({
                    yearsWorked:
                      e.target.value === '' ? null : Number(e.target.value),
                  })
                }
              />
            </label>
            {profile.activity === 'actif' && (
              <label>
                Âge du 1er emploi stable
                <input
                  type="number"
                  min={14}
                  max={45}
                  value={profile.firstJobAge ?? ''}
                  placeholder="ex. 20"
                  onChange={(e) =>
                    patch({
                      firstJobAge:
                        e.target.value === '' ? null : Number(e.target.value),
                    })
                  }
                />
              </label>
            )}
            <label>
              {profile.activity === 'retraite'
                ? 'Pension nette mensuelle (€)'
                : 'Salaire net mensuel (€)'}
              <input
                type="number"
                min={0}
                step={50}
                value={profile.monthlyIncomeNet ?? ''}
                placeholder="ex. 1800"
                onChange={(e) =>
                  patch({
                    monthlyIncomeNet:
                      e.target.value === '' ? null : Number(e.target.value),
                  })
                }
              />
            </label>
          </>
        )}

        {showJob && (
          <label>
            Pénibilité
            <select
              value={profile.penibiliteOverride ?? ''}
              onChange={(e) => {
                const value = e.target.value
                patch({
                  penibiliteOverride:
                    value === '' ? null : (value as PenibiliteLevel),
                })
              }}
            >
              {penibiliteOptions.map((o) => (
                <option key={o.label} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
            <span className={styles.inlineNote}>
              Attribuée : <strong>{penibiliteLabel(resolvedPenibilite)}</strong>
            </span>
          </label>
        )}
      </section>

      <section className={styles.section} aria-labelledby="profile-famille">
        <h3 id="profile-famille" className={styles.sectionTitle}>
          Environnement familial
        </h3>
        <label className={styles.check}>
          <input
            type="checkbox"
            checked={profile.family.partenaire}
            onChange={(e) => patchFamily({ partenaire: e.target.checked })}
          />
          Partenaire / conjoint·e
        </label>
        <label className={styles.check}>
          <input
            type="checkbox"
            checked={profile.family.parentsACharge}
            onChange={(e) => patchFamily({ parentsACharge: e.target.checked })}
          />
          Parent(s) à charge
        </label>
        <label>
          Nombre d’enfants
          <input
            type="number"
            min={0}
            max={12}
            value={profile.family.enfants}
            onChange={(e) =>
              patchFamily({ enfants: Number(e.target.value) || 0 })
            }
          />
        </label>
        <label>
          Nombre de petits-enfants
          <input
            type="number"
            min={0}
            max={20}
            value={profile.family.petitsEnfants}
            onChange={(e) =>
              patchFamily({ petitsEnfants: Number(e.target.value) || 0 })
            }
          />
        </label>
      </section>

      <section className={styles.section} aria-labelledby="profile-patrimoine">
        <h3 id="profile-patrimoine" className={styles.sectionTitle}>
          Patrimoine & propriété
        </h3>
        <label>
          Patrimoine approximatif
          <select
            value={profile.patrimoine}
            onChange={(e) =>
              patch({ patrimoine: e.target.value as PatrimoineTier })
            }
          >
            {patrimoines.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </label>
        <label>
          Logement / biens
          <select
            value={profile.propriete}
            onChange={(e) =>
              patch({ propriete: e.target.value as ProprieteStatus })
            }
          >
            {proprietes.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </label>
        <p className={styles.inlineNote}>
          Sert surtout à comparer les droits de succession / donations selon
          votre capacité à transmettre à vos enfants ou petits-enfants.
        </p>
      </section>

      {onOpenPriorities ? (
        <div className={styles.footerActions}>
          <button
            type="button"
            className={styles.prioritiesBtn}
            onClick={onOpenPriorities}
          >
            Priorités & orientations
          </button>
        </div>
      ) : null}
    </form>
  )
}
