import type { ReactNode } from 'react'
import { navigate } from '../lib/route'
import styles from './DocPage.module.css'

type Props = {
  title: string
  children: ReactNode
}

export function DocPage({ title, children }: Props) {
  return (
    <div className={styles.page}>
      <div className={styles.atmosphere} aria-hidden />
      <header className={styles.top}>
        <button
          type="button"
          className={styles.back}
          onClick={() => navigate('home')}
        >
          ← Retour au comparateur
        </button>
        <h1 className={styles.title}>{title}</h1>
      </header>
      <main className={styles.main}>{children}</main>
    </div>
  )
}
