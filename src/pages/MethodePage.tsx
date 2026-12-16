import { Methodo } from '../components/Methodo'
import { navigate } from '../lib/route'
import { DocPage } from './DocPage'
import styles from './CartesBenefices.module.css'

export function MethodePage() {
  return (
    <DocPage title="Méthode et limites">
      <Methodo showPageLinks={false} />
      <p className={styles.note} style={{ marginTop: '1.25rem' }}>
        <button
          type="button"
          className={styles.partyBtn}
          onClick={() => navigate('cartes')}
        >
          Voir la liste des cartes et des bénéfices →
        </button>
      </p>
    </DocPage>
  )
}
