import { navigate } from '../lib/route'
import styles from './Methodo.module.css'

type Props = {
  /** Liens vers les pages dédiées (masqués si on est déjà sur /methode). */
  showPageLinks?: boolean
}

export function Methodo({ showPageLinks = true }: Props) {
  return (
    <div className={styles.body} aria-label="Méthode et limites">
      <div className={styles.block}>
        <h3>À quoi sert cet outil ?</h3>
        <p>
          C’est une <strong>boussole</strong> pour comparer des programmes
          politiques à votre situation. Ce n’est ni un conseil de vote, ni une
          simulation officielle. Les chiffres sont simplifiés et toujours les
          mêmes pour un même profil : ils servent à comprendre des ordres de
          grandeur, pas à remplir votre déclaration d’impôts. Un parti au
          pouvoir peut aussi être freiné par l’opposition au Parlement et au
          Sénat.
        </p>
        <p>
          Au premier chargement, le profil proposé s’appuie sur des repères
          démographiques (âge, revenu…) et sur un ordre de priorités inspiré de
          l’Eurobaromètre (ce que les Français citent le plus comme problèmes).
          Les « orientations » politiques restent vides : à vous de les remplir
          si vous voulez.
        </p>
      </div>

      <div className={styles.block}>
        <h3>Comment lire le classement ?</h3>
        <p>
          Chaque parti reçoit d’abord des <strong>points</strong> selon
          l’écart avec « Aujourd’hui », l’effet sur votre poche, les cartes du
          programme, les votes passés, puis deux signaux secondaires (chance
          d’être au second tour, et facilité à mettre en œuvre). Ces points sont
          ensuite transformés en un <strong>indice de 0 à 100</strong> : le
          mieux placé pour <em>votre</em> profil vaut 100, le dernier vaut 0,
          les autres sont entre les deux.
        </p>
        <p>
          Un score positif en points bruts peut donc rester bas sur l’indice
          s’il est loin derrière le premier. L’indice dit « mieux pour vous
          dans ce peloton », pas « bon en absolu ».
        </p>
        <ul>
          <li>
            <strong>Chiffres</strong> (salaire, pension, temps de travail, âge
            de départ, reste à charge soins) : le plus important.
          </li>
          <li>
            <strong>Impôts et cotisations</strong> : estimation mensuelle sur
            votre budget — indépendante de vos goûts fiscaux déclarés.
          </li>
          <li>
            <strong>Cartes du programme</strong> : chaque thème dit si la
            mesure est présente, et pour qui elle compte comme un plus ou un
            moins. Les détails et la règle sont sur une page dédiée.
          </li>
          <li>
            <strong>Votes passés</strong> : alignement avec des scrutins
            choisis (ligne majoritaire du groupe à l’époque), pas le programme
            2027 d’un candidat.
          </li>
          <li>
            <strong>Second tour</strong> : estimation à partir de sondages —
            seulement si le programme vous convient déjà. Ce n’est pas une
            consigne de vote.
          </li>
          <li>
            <strong>Coût / faisabilité</strong> : signal secondaire, qualitatif
            (popup dédié).
          </li>
        </ul>
        <p>
          Le bouton <strong>Priorités & orientations</strong> change l’ordre
          des thèmes (ceux en haut pèsent plus sur l’indice). Les orientations
          choisies (loyers, accueil, etc.) servent à la lecture dans chaque
          rubrique, pas au calcul de l’indice.
        </p>
      </div>

      <div className={styles.block}>
        <h3>Couleurs des cartes</h3>
        <p>
          <strong>Vert</strong> = la mesure est présente dans le programme
          encodé. <strong>Rouge</strong> = absente ou en retrait. Ce n’est pas
          « bien » ou « mal pour vous » : une mesure présente peut vous
          défavoriser, et une absence peut vous laisser indifférent.
        </p>
        <ul className={styles.legend} aria-label="Légende de l’indice">
          <li className={styles.legendGood}>
            <span className={styles.dot} aria-hidden />
            Indice ≥ 70 — proche du mieux classé pour votre profil
          </li>
          <li className={styles.legendNeutral}>
            <span className={styles.dot} aria-hidden />
            35 à 69 — milieu de peloton
          </li>
          <li className={styles.legendBad}>
            <span className={styles.dot} aria-hidden />
            Moins de 35 — nettement derrière le premier
          </li>
        </ul>
      </div>

      <div className={styles.block}>
        <h3>Ce qui est volontairement simplifié</h3>
        <ul>
          <li>
            <strong>Fiscalité</strong> : barème simplifié, pas un avis
            d’imposition.
          </li>
          <li>
            <strong>Soins</strong> : panier mensuel illustratif, pas votre
            mutuelle réelle.
          </li>
          <li>
            <strong>Climat / monde des enfants</strong> : scénarios
            pédagogiques par parti, pas une prévision scientifique fine.
          </li>
          <li>
            <strong>Emploi ou dette nationale</strong> : pas de modèle
            économique complet.
          </li>
        </ul>
        <p className={styles.note}>
          L’absence d’un détail n’est pas un jugement : c’est une limite
          d’encodage pour garder l’outil lisible.
        </p>
      </div>

      <div className={styles.block}>
        <h3>Où voir le détail des cartes ?</h3>
        <p>
          Pour chaque parti et chaque thème, une page liste la position, si la
          mesure est retenue, à qui elle est attribuée comme un plus ou un
          moins, et pourquoi — en langage clair.
        </p>
        {showPageLinks ? (
          <div className={styles.links}>
            <button
              type="button"
              className={styles.linkBtn}
              onClick={() => navigate('cartes')}
            >
              Ouvrir la liste des cartes et des bénéfices
            </button>
            <button
              type="button"
              className={styles.linkBtnSecondary}
              onClick={() => navigate('methode')}
            >
              Ouvrir cette méthode en page entière
            </button>
          </div>
        ) : null}
      </div>

      <div className={styles.block}>
        <h3>Partis et thèmes couverts</h3>
        <p>
          PCF, LFI / Écologistes (coalition présidentielle déc. 2026), PS /
          Place publique, Ensemble, Horizons, LR, Nouvelle Énergie (Lisnard),
          RN, plus la colonne « Aujourd’hui ». Thèmes : salaires, retraites,
          fiscalité, santé, logement, écologie, sécurité, immigration, laïcité,
          discriminations, institutions, Europe, défense, outre-mer, justice,
          emploi, et votes par grands pôles.
        </p>
        <p className={styles.note}>
          Outil citoyen indépendant, non affilié à un parti. Vérifiez toujours
          les sources indiquées sur les cartes.
        </p>
      </div>
    </div>
  )
}
