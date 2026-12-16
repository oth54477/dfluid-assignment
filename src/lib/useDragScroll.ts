import { useEffect, type RefObject } from 'react'

/** 이만큼(px) 움직이기 전까지는 클릭으로 본다 — 손떨림 클릭이 드래그로 먹히지 않게 */
export const DRAG_THRESHOLD = 5
/** 한 장 안에서 이만큼 이상 끌었으면 놓을 때 그 방향의 다음 장으로 넘긴다 */
const FLICK_DISTANCE = 50

/**
 * 가로 스크롤 목록을 마우스로 끌어 넘긴다. 터치·펜은 브라우저 기본 스크롤(스냅 포함)에 맡긴다.
 * - 끄는 동안은 스냅을 끄고(`data-dragging`) 포인터를 1:1 로 따른다.
 * - 놓으면 가장 가까운 카드(한 장 안에서 충분히 끌었으면 그 방향 다음 장)로 맞춘 뒤 스냅을 되돌린다.
 * - 임계값을 넘긴 드래그 뒤의 click 은 캡처 단계에서 막는다 — 끌다 놓은 자리의 버튼이 눌리지 않게.
 */
export function useDragScroll(ref: RefObject<HTMLElement | null>, enabled = true) {
  useEffect(() => {
    const el = ref.current
    if (!el || !enabled) return

    let start: { x: number; left: number; index: number; id: number } | null = null
    let dragging = false
    let swallowClick = false
    let settleTimer = 0
    let target = 0

    const snapPoints = () => {
      const base = el.getBoundingClientRect().left - el.scrollLeft
      const max = el.scrollWidth - el.clientWidth
      return [...el.children].map((c) => Math.min(c.getBoundingClientRect().left - base, max))
    }
    const nearest = (points: number[], left: number) =>
      points.reduce(
        (best, p, i) => (Math.abs(p - left) < Math.abs(points[best] - left) ? i : best),
        0,
      )

    const restoreSnap = () => {
      window.clearTimeout(settleTimer)
      el.removeEventListener('scrollend', onScrollEnd)
      delete el.dataset.dragging
    }
    // 마지막 pointermove 의 즉시 스크롤이 남긴 scrollend 가 smooth 이동보다 먼저 올 수 있다 — 목표에 닿았을 때만 스냅을 켠다
    const onScrollEnd = () => {
      if (Math.abs(el.scrollLeft - target) <= 1) restoreSnap()
    }

    /** 가장 가까운(또는 넘긴 방향의) 카드로 맞추고, 도착하면 스냅을 되돌린다 */
    const settle = (fromIndex: number, fromLeft: number) => {
      const points = snapPoints()
      let index = nearest(points, el.scrollLeft)
      const moved = el.scrollLeft - fromLeft
      if (index === fromIndex && Math.abs(moved) >= FLICK_DISTANCE) {
        index = Math.max(0, Math.min(points.length - 1, fromIndex + Math.sign(moved)))
      }
      target = points[index] ?? 0
      const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
      // 스냅을 켠 채로 smooth 스크롤하면 브라우저가 중간에 다시 맞추려 해 튄다 — 도착한 뒤에 켠다
      el.addEventListener('scrollend', onScrollEnd)
      settleTimer = window.setTimeout(restoreSnap, 700) // scrollend 가 없는 브라우저
      el.scrollTo({ left: target, behavior: reduce ? 'auto' : 'smooth' })
    }

    const finish = () => {
      if (!start) return
      const { index, left } = start
      start = null
      if (!dragging) {
        // 맞추는 도중 다시 눌렀다 그냥 뗀 경우 — 멈춘 자리에서 다시 맞춘다
        if ('dragging' in el.dataset) settle(nearest(snapPoints(), el.scrollLeft), el.scrollLeft)
        return
      }
      dragging = false
      swallowClick = true
      settle(index, left)
    }

    const onDown = (e: PointerEvent) => {
      swallowClick = false
      if (e.pointerType !== 'mouse' || e.button !== 0) return
      // 가로 스크롤바를 잡은 경우는 브라우저에 맡긴다
      if (e.clientY - el.getBoundingClientRect().top > el.clientHeight) return
      const settling = 'dragging' in el.dataset
      // 맞추는 중이면 스냅을 켜지 않은 채 그 자리에서 멈춰 잡는다(켜면 브라우저가 다시 맞춰 튄다)
      window.clearTimeout(settleTimer)
      el.removeEventListener('scrollend', onScrollEnd)
      if (settling) el.scrollTo({ left: el.scrollLeft, behavior: 'instant' })
      start = {
        x: e.clientX,
        left: el.scrollLeft,
        index: nearest(snapPoints(), el.scrollLeft),
        id: e.pointerId,
      }
      dragging = false
    }

    const onMove = (e: PointerEvent) => {
      if (!start || e.pointerId !== start.id) return
      // 버튼을 레일 밖에서 떼 pointerup 을 못 받았으면 여기서 끝낸다 — hover 만으로 끌리지 않게
      if ((e.buttons & 1) === 0) return finish()
      const dx = e.clientX - start.x
      if (!dragging) {
        if (Math.abs(dx) < DRAG_THRESHOLD) return
        dragging = true
        el.dataset.dragging = ''
        el.setPointerCapture?.(e.pointerId)
        window.getSelection()?.removeAllRanges()
      }
      e.preventDefault()
      el.scrollLeft = start.left - dx
    }

    const onUp = (e: PointerEvent) => {
      if (start && e.pointerId === start.id) finish()
    }

    const onClick = (e: MouseEvent) => {
      if (!swallowClick) return
      swallowClick = false
      e.preventDefault()
      e.stopPropagation()
    }

    // 끌기 중 이미지 기본 드래그(고스트 이미지)가 시작되면 pointercancel 로 끊긴다
    const onDragStart = (e: DragEvent) => e.preventDefault()

    el.addEventListener('pointerdown', onDown)
    el.addEventListener('pointermove', onMove)
    el.addEventListener('pointerup', onUp)
    el.addEventListener('pointercancel', onUp)
    el.addEventListener('click', onClick, true)
    el.addEventListener('dragstart', onDragStart)
    return () => {
      restoreSnap()
      el.removeEventListener('pointerdown', onDown)
      el.removeEventListener('pointermove', onMove)
      el.removeEventListener('pointerup', onUp)
      el.removeEventListener('pointercancel', onUp)
      el.removeEventListener('click', onClick, true)
      el.removeEventListener('dragstart', onDragStart)
    }
  }, [ref, enabled])
}
