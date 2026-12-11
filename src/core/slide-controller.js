import { gsap } from 'gsap'
import { motion } from './motion-config'

const gestures = { quiet: 160, threshold: 28, swipe: 48 }

export function startPresentation(slides) {
  const media = matchMedia('(prefers-reduced-motion: reduce)')
  let current = 0
  let locked = true
  let transition

  function activate(slide, active) {
    slide.root.inert = !active
    slide.root.classList.toggle('active', active)
  }

  slides.forEach(slide => {
    activate(slide, false)
    slide.reset()
  })

  function settle() {
    locked = false
    slides[current + 1]?.ready()
  }

  Promise.all([slides[0].ready(), document.fonts.ready]).then(() => {
    activate(slides[0], true)
    slides[0].enter(media.matches)
    settle()
  })

  async function go(to) {
    if (locked || to === current || !slides[to]) return
    locked = true
    const outgoing = slides[current]
    const incoming = slides[to]
    const direction = Math.sign(to - current)
    await incoming.ready()
    const moveFocus = outgoing.root.contains(document.activeElement)
    outgoing.exit()
    outgoing.root.inert = true
    incoming.reset()
    current = to

    function complete() {
      activate(outgoing, false)
      gsap.set([outgoing.root, incoming.root], { clearProps: 'transform' })
      outgoing.reset()
      if (moveFocus) {
        incoming.root.tabIndex = -1
        incoming.root.focus({ preventScroll: true })
      }
      transition = null
      settle()
    }

    if (media.matches) {
      incoming.enter(true)
      activate(incoming, true)
      complete()
      return
    }

    gsap.set(incoming.root, { yPercent: direction * 100 })
    activate(incoming, true)
    transition = gsap.timeline({
      defaults: { duration: motion.transition, ease: motion.transitionEase },
      onComplete: complete,
    })
      .to(outgoing.root, { yPercent: -direction * 100 }, 0)
      .to(incoming.root, { yPercent: 0 }, 0)
      .call(() => incoming.enter(false), [], motion.transition - incoming.lead)
  }

  document.querySelector('.back-to-start').addEventListener('click', () => go(0))

  media.addEventListener('change', () => {
    if (!media.matches) return
    transition?.progress(1)
    const active = slides[current]
    active.exit()
    active.enter(true)
  })

  let lastWheel = -Infinity
  let distance = 0
  let consumedDirection = 0
  window.addEventListener('wheel', event => {
    if (event.ctrlKey || Math.abs(event.deltaX) > Math.abs(event.deltaY) || !event.deltaY) return
    event.preventDefault()
    const delta = event.deltaY * [1, 16, innerHeight][event.deltaMode]
    const direction = Math.sign(delta)
    if (!locked && event.timeStamp - lastWheel > gestures.quiet) {
      distance = 0
      consumedDirection = 0
    }
    lastWheel = event.timeStamp
    // Suppress only the tail of the gesture that caused the transition.
    // A deliberate reversal can reach the threshold without a quiet interval.
    if (locked) consumedDirection ||= direction
    if (locked || direction === consumedDirection) {
      distance = 0
      return
    }
    if (Math.sign(distance) !== direction) distance = 0
    distance += delta
    if (Math.abs(distance) < gestures.threshold) return
    distance = 0
    consumedDirection = direction
    go(current + direction)
  }, { passive: false })

  window.addEventListener('keydown', event => {
    if (event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return
    const destinations = {
      ArrowUp: current - 1, ArrowDown: current + 1,
      PageUp: current - 1, PageDown: current + 1,
      Home: 0, End: slides.length - 1,
    }
    if (!Object.hasOwn(destinations, event.key)) return
    event.preventDefault()
    if (!event.repeat) go(destinations[event.key])
  })

  let start
  window.addEventListener('touchstart', event => {
    start = !locked && event.touches.length === 1 ? event.touches[0] : null
  }, { passive: true })
  window.addEventListener('touchcancel', () => { start = null })
  window.addEventListener('touchend', event => {
    if (!start) return
    const end = event.changedTouches[0]
    const dy = start.clientY - end.clientY
    const dx = start.clientX - end.clientX
    start = null
    if (Math.abs(dy) > Math.max(gestures.swipe, Math.abs(dx))) go(current + Math.sign(dy))
  })
}
