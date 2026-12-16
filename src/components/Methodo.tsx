import styles from './Methodo.module.css'

export function Methodo() {
  return (
    <div className={styles.body} aria-label="Méthode et limites">
      <div className={styles.block}>
        <h3>Ce que fait cet outil</h3>
        <p>
          C’est une <strong>boussole pédagogique</strong>, pas un simulateur
          officiel ni un conseil de vote. Il traduit des mesures encodées et des
          stances de programmes en impacts illustratifs sur un profil, avec des
          sources. Les chiffres sont déterministes et simplifiés.
        </p>
        <p>
          Au premier chargement, le <strong>profil type</strong> combine des
          repères démographiques INSEE (âge médian, revenu d’ordre médian,
          etc.) et un ordre de priorités inspiré de l’
          <strong>Eurobaromètre Standard</strong> (Commission européenne) sur
          les problèmes les plus importants en France — pas un média partisan.
          Les orientations politiques restent vides par défaut.
        </p>
      </div>

      <div className={styles.block}>
        <h3>L’« indice » n’est pas un verdict</h3>
        <p>
          Le classement repose sur des <strong>points bruts</strong>{' '}
          (heuristique), puis un <strong>indice relatif 0–100</strong> dans le
          peloton affiché : le 1er = 100, le dernier = 0, les autres au prorata.
          Ainsi un « +10 » brut face à un « +46 » apparaît bas (loin du 1er),
          pas « plutôt favorable » juste parce qu’il est positif. Ce n’est ni un
          bien-être mesuré ni un conseil de vote.
        </p>
        <p>
          L’indice vise surtout le <strong>« mieux pour vous »</strong> (pas «
          le programme a une case cochée »). Points bruts :
        </p>
        <ul>
          <li>
            <strong>écarts chiffrés</strong> vs « Aujourd’hui » (salaire,
            pension, durée, âge, reste à charge) — poids principal ;
          </li>
          <li>
            <strong>fiscal</strong> : par défaut, gain mensuel estimé (CSG /
            IR). Si vous choisissez l’orientation{' '}
            <em>redistribuer / taxer le haut</em>, ce n’est plus le gain CSG
            pour tous qui prime ;
          </li>
          <li>
            <strong>cartes signées</strong> : <code>benefitHints</code> (qui
            gagne / perd) — signe −1 / 0 / +1, pas le seul « existe » ;
          </li>
          <li>
            <strong>orientations</strong> (popup Priorités) : une ligne
            politique par thème qui pèse sur le score ;
          </li>
          <li>
            <strong>votes</strong> : alignement à <code>helpsProfileIf</code> ;
          </li>
          <li>
            <strong>viabilité 2ᵉ tour</strong> : estimation sondages, seulement
            si l’offre vous correspond déjà —{' '}
            <strong>pas une consigne de vote</strong> ;
          </li>
          <li>
            <strong>exécutabilité</strong> (popup Coût / faisabilité) : signal
            secondaire.
          </li>
        </ul>
        <p>
          Le bouton <strong>Priorités & orientations</strong> ouvre le
          réordonnancement (rang 1 ≈ ×3,2 ; dernier ≈ ×0,45) et les orientations
          par thème. Chaque carte du classement montre l’indice 0–100, les
          points bruts, la chance estimée de 2ᵉ tour, et la décomposition.
        </p>
        <p className={styles.note}>
          Ex. sans viabilité, un PS « haut » sur le pouvoir d’achat peut
          masquer une offre de gauche plus souvent dans le duo de tête des
          enquêtes. Les % 2ᵉ tour sont une heuristique datée, pas une prédiction
          électorale.
        </p>
        <p className={styles.legendIntro}>
          Couleurs = place dans le peloton (indice relatif) :
        </p>
        <ul className={styles.legend} aria-label="Légende de l’indice">
          <li className={styles.legendGood}>
            <span className={styles.dot} aria-hidden />≥ 70 / 100 — proche du
            mieux classé pour votre profil
          </li>
          <li className={styles.legendNeutral}>
            <span className={styles.dot} aria-hidden />
            35–69 / 100 — milieu de peloton
          </li>
          <li className={styles.legendBad}>
            <span className={styles.dot} aria-hidden />
            &lt; 35 / 100 — nettement derrière le 1er
          </li>
        </ul>
      </div>

      <div className={styles.block}>
        <h3>Vert / rouge = présence, pas « bien / mal pour vous »</h3>
        <p>
          Une carte verte signifie surtout qu’une orientation ou une mesure est{' '}
          <strong>affichée dans le programme encodé</strong>. Elle peut vous
          être défavorable. Une carte rouge signifie absence ou retrait relatif
          — pas forcément une mauvaise nouvelle pour votre cas.
        </p>
      </div>

      <div className={styles.block}>
        <h3>Fiscalité, soins, climat</h3>
        <ul>
          <li>
            <strong>Fiscalité</strong> : barème IR + CSG indicative, règles
            parti par parti très simplifiées — pas un avis d’imposition.
          </li>
          <li>
            <strong>Soins</strong> : panier mensuel illustratif × taux de prise
            en charge — ordre de grandeur, pas votre mutuelle réelle.
          </li>
          <li>
            <strong>Climat / géopolitique « monde des enfants »</strong> :
            scénarios pédagogiques par parti (±°C, risque de conflit),{' '}
            <em>non scientifiques au sens d’une attribution causale fine</em>.
          </li>
        </ul>
      </div>

      <div className={styles.block}>
        <h3>Chance d’accéder au 2ᵉ tour</h3>
        <p>
          Chaque carte du classement affiche une estimation (ex. « 2e tour ~52 %
          · Plausible »). Elle repose sur les intentions de vote 1er tour
          publiées fin 2026, traduites en probabilité pédagogique d’être dans le
          duo qualifié. Dans l’indice, ce signal ne compte que si l’offre vous
          est déjà favorable.
        </p>
      </div>

      <div className={styles.block}>
        <h3>Votes passés</h3>
        <p>
          Sélection limitée de scrutins emblématiques ; positions ={' '}
          <strong>ligne majoritaire de groupe</strong> à la date du vote, pas le
          programme 2027 d’un candidat. Pour l’indice, chaque scrutin a une
          règle pédagogique (qui gagne si « pour » / « contre ») et une courte
          rationale — interprétation assumée, pas une vérité unique.
        </p>
      </div>

      <div className={styles.block}>
        <h3>Périmètre actuel (inclus)</h3>
        <p>
          Salaire / indexations, durée du travail, retraite, Sécu / reste à
          charge, fiscalité simplifiée, financement, héritage, services publics,
          mobilité scolaire, écologie, sécurité, géopolitique / climat pour
          descendants, plus les axes programmes : immigration, laïcité,
          institutions / Ve République, Europe, logement, défense, outre-mer,
          justice pénale, cohérence budgétaire (« qui paie »), emploi macro — et
          une sélection de votes.
        </p>
        <p>
          Partis (gauche → droite) : PCF, LFI, PS/PP, Écologistes, Ensemble,
          Horizons, LR, RN (+ colonne « Aujourd’hui »).
        </p>
      </div>

      <div className={styles.block}>
        <h3>Limites restantes</h3>
        <p>
          Pas de chiffrage macro exhaustif ni de simulation d’emploi
          économétrique ; pas de couverture de tous les scrutins ; les stances
          restent des synthèses encodées. Voir aussi le popup{' '}
          <strong>Coût / faisabilité</strong> (qualitatif, thèmes sélectionnés).
        </p>
        <p className={styles.note}>
          L’absence d’un détail n’est pas un jugement : c’est une limite
          d’encodage volontaire pour garder l’outil lisible.
        </p>
      </div>

      <div className={styles.block}>
        <h3>Traçabilité</h3>
        <p>
          Données dans le dépôt (<code>src/data/</code>) : programmes,
          fiscal.json, votes.json, climat.json, feasibility.json, baseline,
          secondRound.json. Sources liées sur chaque carte. Outil citoyen
          indépendant, non affilié à un parti.
        </p>
      </div>
    </div>
  )
}
