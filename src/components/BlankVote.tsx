import styles from './Methodo.module.css'

/**
 * Popup pédagogique « Voter blanc ? » — angle hybride :
 * mécanique électorale + lecture stratégique du 1er tour, sans consigne nominative.
 */
export function BlankVote() {
  return (
    <div className={styles.body} aria-label="Voter blanc ou s’abstenir">
      <div className={styles.block}>
        <h3>Ce n’est pas une consigne de vote</h3>
        <p>
          Cette page explique comment le droit électoral compte les voix, et
          quelles conséquences concrètes ont l’abstention, le vote blanc et le
          vote nul. L’outil ne vous dit pas pour qui voter.
        </p>
      </div>

      <div className={styles.block}>
        <h3>Trois gestes très différents</h3>
        <ul>
          <li>
            <strong>S’abstenir</strong> : ne pas se rendre au vote. On n’est
            pas compté parmi les votants.
          </li>
          <li>
            <strong>Voter blanc</strong> : enveloppe vide ou bulletin blanc.
            Depuis la loi du 21 février 2014, ces bulletins sont décomptés à
            part et mentionnés dans les résultats, mais{' '}
            <strong>ils n’entrent pas dans les suffrages exprimés</strong>.
          </li>
          <li>
            <strong>Voter nul</strong> : bulletin non conforme (annoté,
            déchiré, etc.). Hors suffrages exprimés, comme le blanc.
          </li>
        </ul>
        <p className={styles.note}>
          Sources : Conseil constitutionnel ; ministère de l’Intérieur ;
          Service-Public / Vie publique.
        </p>
      </div>

      <div className={styles.block}>
        <h3>Qui décide vraiment du résultat ?</h3>
        <p>
          À la présidentielle, l’élection au premier tour (majorité absolue) et
          le classement des candidats se jouent sur les{' '}
          <strong>suffrages exprimés</strong> : votants moins blancs moins
          nuls. Un blanc ou une abstention{' '}
          <strong>ne déplacent pas le score entre candidats</strong>.
        </p>
        <p>
          En pratique : lorsque vous n’exprimez pas de préférence pour un nom,
          vous laissez le choix final à celles et ceux qui, eux, placent un
          bulletin nominatif dans l’urne. Ce n’est ni un “annulation” du
          scrutin, ni un vote “contre tout le monde” au sens du décompte
          légal — c’est un signal politique visible (surtout le blanc), sans
          effet sur le vainqueur.
        </p>
      </div>

      <div className={styles.block}>
        <h3>Qui compose le corps électoral effectif ?</h3>
        <p>
          La participation n’est pas uniforme. Les enquêtes et bilans Insee /
          Cevipof montrent depuis longtemps des écarts selon l’âge, le diplôme
          et la situation sociale : certaines catégories se déplacent nettement
          plus que d’autres. Se retirer du scrutin accroît donc le{' '}
          <strong>poids relatif</strong> de ceux qui votent déjà — quel que
          soit leur profil.
        </p>
        <p>
          Dire que “ce sont les médias qui choisissent à votre place” serait
          excessif. En revanche, le débat public, les enquêtes d’opinion et les
          cadres partisans pèsent davantage sur le résultat lorsque moins
          d’électeurs expriment un choix. Moins il y a de suffrages exprimés,
          plus chaque voix nominative compte.
        </p>
      </div>

      <div className={styles.block}>
        <h3>Le premier tour n’est pas un “avis” : il qualifie</h3>
        <p>
          En présidentielle, sauf majorité absolue dès le premier tour, seuls{' '}
          <strong>les deux candidats en tête</strong> accèdent au second. Le
          premier tour choisit donc le duo final autant que le second choisit
          le vainqueur.
        </p>
        <p>
          Dans plusieurs élections récentes, et dans une grande partie des
          intentions de vote publiées pour 2027, une offre d’extrême droite
          figure très haut au premier tour. Si votre priorité personnelle est
          d’obtenir un second tour où cette offre peut être mise en minorité,
          alors le premier tour devient un{' '}
          <strong>arbitrage de qualification</strong> : il s’agit de faire
          exister, dans le duo, une candidature capable d’agréger un front plus
          large au second tour.
        </p>
        <p>
          Ce n’est qu’<em>une</em> logique parmi d’autres (préférence de
          programme, vote de conviction, refus du “vote utile”, etc.). Un vote
          de qualification peut écarter le candidat que vous préférez le plus :
          c’est un coût assumé, pas une vérité morale. Les pastilles « 2ᵉ tour »
          du classement de cet outil donnent un ordre de grandeur pédagogique
          (sondages), pas une prédiction ni un ordre de voter pour un camp.
        </p>
      </div>

      <div className={styles.block}>
        <h3>En résumé</h3>
        <ul>
          <li>
            Blanc et abstention ne choisissent pas entre les candidats
            présents.
          </li>
          <li>
            Ceux qui expriment un suffrage tranchent à leur place.
          </li>
          <li>
            Au premier tour, on choisit aussi qui aura le droit d’exister au
            second — y compris face à l’extrême droite, si c’est votre critère.
          </li>
        </ul>
        <p className={styles.note}>
          Pour comparer les programmes (plutôt que les seules personnalités),
          utilisez le profil et le classement de cet outil — puis vérifiez les
          sources sur chaque carte.
        </p>
      </div>

      <div className={styles.block}>
        <h3>Sources</h3>
        <ul>
          <li>
            <a
              href="https://presidentielle2022.conseil-constitutionnel.fr/le-vote/etre-electeur-et-voter/vote-blanc-comptabilise.html"
              target="_blank"
              rel="noreferrer"
            >
              Conseil constitutionnel — comptabilisation du vote blanc
            </a>
          </li>
          <li>
            <a
              href="https://www.interieur.gouv.fr/archive/qu-est-ce-que-le-vote-blanc"
              target="_blank"
              rel="noreferrer"
            >
              Ministère de l’Intérieur — qu’est-ce que le vote blanc ?
            </a>
          </li>
          <li>
            <a
              href="https://www.service-public.gouv.fr/particuliers/actualites/A15611"
              target="_blank"
              rel="noreferrer"
            >
              Service-Public — abstention, blanc, nul
            </a>
          </li>
          <li>
            <a
              href="https://www.info.gouv.fr/actualite/comment-se-deroule-une-election-presidentielle-en-france"
              target="_blank"
              rel="noreferrer"
            >
              info.gouv.fr — déroulement de la présidentielle
            </a>
          </li>
          <li>
            Insee / Cevipof — bilans et enquêtes sur la participation selon
            l’âge, le diplôme et le milieu social (rapports électoraux
            récurrents).
          </li>
        </ul>
      </div>
    </div>
  )
}
