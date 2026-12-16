import { useEffect, useState, type DragEvent } from 'react'
import type { PriorityId, Profile } from '../types'
import {
  normalizePriorities,
  PRIORITY_DEFS,
  priorityLabel,
} from '../lib/priorities'
import {
  directionScopeShownOnPriority,
  type DirectionId,
  type DirectionScope,
} from '../lib/priorityDirections'
import styles from './PrioritiesPanel.module.css'

interface Props {
  profile: Profile
  onChange: (next: Profile) => void
}

/** HTML5 DnD est peu fiable au doigt : on le réserve au pointeur fin. */
function useFinePointerDrag(): boolean {
  const [ok, setOk] = useState(false)
  useEffect(() => {
    const mq = window.matchMedia('(hover: hover) and (pointer: fine)')
    const sync = () => setOk(mq.matches)
    sync()
    mq.addEventListener('change', sync)
    return () => mq.removeEventListener('change', sync)
  }, [])
  return ok
}

export function PrioritiesPanel({ profile, onChange }: Props) {
  const priorities = normalizePriorities(profile.priorities)
  const canDrag = useFinePointerDrag()
  const [dragId, setDragId] = useState<PriorityId | null>(null)
  const [overId, setOverId] = useState<PriorityId | null>(null)

  function patch(partial: Partial<Profile>) {
    onChange({ ...profile, ...partial })
  }

  function movePriority(id: PriorityId, dir: -1 | 1) {
    const idx = priorities.indexOf(id)
    if (idx < 0) return
    const next = idx + dir
    if (next < 0 || next >= priorities.length) return
    const ordered = [...priorities]
    ;[ordered[idx], ordered[next]] = [ordered[next], ordered[idx]]
    patch({ priorities: ordered })
  }

  function reorder(fromId: PriorityId, toId: PriorityId) {
    const from = priorities.indexOf(fromId)
    const to = priorities.indexOf(toId)
    if (from < 0 || to < 0 || from === to) return
    const ordered = [...priorities]
    ordered.splice(from, 1)
    ordered.splice(to, 0, fromId)
    patch({ priorities: ordered })
  }

  function onPriorityDragStart(e: DragEvent, id: PriorityId) {
    if (!canDrag) {
      e.preventDefault()
      return
    }
    setDragId(id)
    e.dataTransfer.effectAllowed = 'move'
    e.dataTransfer.setData('text/plain', id)
  }

  function onPriorityDragOver(e: DragEvent, id: PriorityId) {
    if (!canDrag) return
    e.preventDefault()
    e.dataTransfer.dropEffect = 'move'
    if (overId !== id) setOverId(id)
  }

  function onPriorityDrop(e: DragEvent, id: PriorityId) {
    if (!canDrag) return
    e.preventDefault()
    const fromId = (e.dataTransfer.getData('text/plain') || dragId) as PriorityId
    if (fromId) reorder(fromId, id)
    setDragId(null)
    setOverId(null)
  }

  function onPriorityDragEnd() {
    setDragId(null)
    setOverId(null)
  }

  const orientedCount = priorities.filter((id) =>
    directionScopeShownOnPriority(id, priorities),
  ).length

  return (
    <div className={styles.wrap}>
      <p className={styles.intro}>
        Ordre ≈ préoccupations nationales (Eurobaromètre).{' '}
        {canDrag ? (
          <>
            Glissez la poignée ⋮⋮ ou utilisez ↑↓ — rang 1 pèse le plus sur
            l’indice.
          </>
        ) : (
          <>
            Sur mobile, réordonnez avec les boutons ↑↓ — rang 1 pèse le plus sur
            l’indice.
          </>
        )}{' '}
        Orientations optionnelles, <strong>hors score</strong>. Laissez
        « Indifférent » si pas d’avis.
      </p>
      <p className={styles.meta}>
        {orientedCount} thèmes avec orientation · {priorities.length} priorités
      </p>

      <ol className={styles.priorityList}>
        {priorities.map((id, i) => {
          const def = PRIORITY_DEFS.find((d) => d.id === id)
          const dragging = dragId === id
          const dropTarget = overId === id && dragId !== null && dragId !== id
          const scopeDef = directionScopeShownOnPriority(id, priorities)
          const selectedDir = scopeDef
            ? ((profile.directions ?? {})[scopeDef.scope] ?? '')
            : ''
          return (
            <li
              key={id}
              className={`${styles.priorityItem} ${scopeDef ? styles.priorityItemWithDir : ''} ${dragging ? styles.priorityDragging : ''} ${dropTarget ? styles.priorityDropTarget : ''} ${canDrag ? styles.priorityItemDesktop : ''}`}
              onDragOver={(e) => onPriorityDragOver(e, id)}
              onDrop={(e) => onPriorityDrop(e, id)}
              onDragEnd={onPriorityDragEnd}
              onDragLeave={() => {
                if (overId === id) setOverId(null)
              }}
            >
              {canDrag ? (
                <span
                  className={styles.priorityHandle}
                  draggable
                  onDragStart={(e) => onPriorityDragStart(e, id)}
                  aria-hidden
                  title="Glisser pour réordonner"
                >
                  ⋮⋮
                </span>
              ) : (
                <span className={styles.priorityHandleSpacer} aria-hidden />
              )}
              <span className={styles.priorityRank}>{i + 1}</span>
              <div className={styles.priorityText}>
                <span className={styles.priorityLabel} title={def?.hint}>
                  {priorityLabel(id)}
                </span>
                {scopeDef ? (
                  <label
                    className={styles.directionInCard}
                    onPointerDown={(e) => e.stopPropagation()}
                    onMouseDown={(e) => e.stopPropagation()}
                  >
                    <span className={styles.directionInCardLabel}>
                      {scopeDef.label}
                    </span>
                    <select
                      value={selectedDir}
                      draggable={false}
                      aria-label={scopeDef.label}
                      title={
                        selectedDir
                          ? scopeDef.options.find((o) => o.id === selectedDir)
                              ?.hint
                          : scopeDef.label
                      }
                      onClick={(e) => e.stopPropagation()}
                      onChange={(e) => {
                        const next = { ...(profile.directions ?? {}) }
                        const v = e.target.value as DirectionId | ''
                        if (!v) delete next[scopeDef.scope as DirectionScope]
                        else next[scopeDef.scope as DirectionScope] = v
                        patch({ directions: next })
                      }}
                    >
                      <option value="">Indifférent</option>
                      {scopeDef.options.map((o) => (
                        <option key={o.id} value={o.id}>
                          {o.label}
                        </option>
                      ))}
                    </select>
                  </label>
                ) : null}
              </div>
              <div className={styles.priorityMoves}>
                <button
                  type="button"
                  className={styles.priorityBtn}
                  aria-label={`Monter ${priorityLabel(id)}`}
                  disabled={i === 0}
                  onClick={() => movePriority(id, -1)}
                >
                  ↑
                </button>
                <button
                  type="button"
                  className={styles.priorityBtn}
                  aria-label={`Descendre ${priorityLabel(id)}`}
                  disabled={i === priorities.length - 1}
                  onClick={() => movePriority(id, 1)}
                >
                  ↓
                </button>
              </div>
            </li>
          )
        })}
      </ol>
    </div>
  )
}
