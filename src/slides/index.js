import { gsap } from 'gsap'
import { motion as m } from '../core/motion-config'
import { createLogo } from '../animations/logo'

function entrance() {
  return gsap.timeline({ paused: true, defaults: { ease: m.ease, duration: m.reveal } })
}

function zoom(timeline, image) {
  timeline
    .from(image, { opacity: 0, duration: m.fade }, 0)
    .from(image, { scale: m.scale, duration: m.zoom, ease: m.zoomEase }, 0)
}

function artwork(root) {
  const timeline = entrance()
  const select = gsap.utils.selector(root)
  const [photo] = select('.photo')
  if (root.matches('.website')) {
    timeline.from([photo, ...select('.phone')], {
      opacity: 0, duration: m.fade, stagger: m.rightDelay,
    })
  } else if (photo) {
    zoom(timeline, photo)
  }

  if (root.matches('.cover')) {
    timeline
      .from(select('h1 > span > span'), { yPercent: 110, stagger: m.stagger }, m.headingDelay)
      .from(select('.concept'), { opacity: 0, y: m.rise }, m.conceptDelay)
  } else if (root.matches('.variants')) {
    timeline.from(select('figure'), {
      opacity: 0, y: m.rise, duration: m.variantDuration,
      stagger: m.variantStagger, ease: 'power2.out',
    })
  } else if (root.matches('.cards')) {
    timeline.from(select('.stationery img'), {
      opacity: 0, y: m.rise, stagger: m.stagger,
    }, m.rightDelay)
  }
  return timeline
}

function logoSlide(root) {
  const select = gsap.utils.selector(root)
  const [stage] = select('.logo-stage')
  const logo = createLogo(stage)
  // The final Figma logo is optically centered at x = 494.1 on a 1920-wide frame.
  const split = entrance()
    .to(stage, { xPercent: -24.265625, duration: m.split, ease: m.transitionEase }, m.logoHold)
    .from(select('.idea'), { xPercent: 100, duration: m.split, ease: m.transitionEase }, '<')
    .from(select('.idea h3, .formula > *, .idea p'), {
      opacity: 0, y: m.rise, stagger: m.ideaStagger,
    }, m.logoHold + m.ideaDelay)

  return {
    reset() {
      split.pause(0)
      logo.reset()
    },
    enter(reduced) {
      if (reduced) {
        logo.finish()
        split.progress(1).pause()
      } else {
        logo.play(() => split.play(0))
      }
    },
    exit() {
      logo.stop()
      split.pause()
    },
  }
}

function socialSlide(root) {
  const track = root.querySelector('.track')
  const posts = track.firstElementChild
  const copy = posts.cloneNode(true)
  copy.setAttribute('aria-hidden', 'true')
  track.append(copy)

  // Each half includes one trailing gap. A full cycle advances exactly one half,
  // even when a resize changes the width of the cards mid-animation.
  const loop = gsap.to(track, {
    paused: true, xPercent: -50, repeat: -1, ease: 'none',
    duration: posts.childElementCount * (269 + 50) / m.postSpeed,
  })
  const fade = entrance().from(root.querySelector('.vk-cover'), { opacity: 0, duration: m.fade })
  let moving = false
  const sync = () => loop.paused(!moving || document.hidden)
  document.addEventListener('visibilitychange', sync)

  return {
    reset() {
      loop.pause(0)
      fade.pause(0)
    },
    enter(reduced) {
      if (reduced) fade.progress(1).pause()
      else fade.play(0)
      moving = !reduced
      sync()
    },
    exit() {
      moving = false
      sync()
      fade.pause()
    },
  }
}

export function createSlide(root) {
  let animation
  if (root.matches('.logo')) animation = logoSlide(root)
  else if (root.matches('.social')) animation = socialSlide(root)
  else {
    const timeline = artwork(root)
    animation = {
      reset: () => timeline.pause(0),
      enter: reduced => reduced ? timeline.progress(1).pause() : timeline.play(0),
      exit: () => timeline.pause(),
    }
  }
  const images = Array.from(root.querySelectorAll('img'))
  return {
    root,
    // Let the photo fade in over the final part of the slide transition.
    lead: root.querySelector('.photo') ? m.photoLead : 0,
    ...animation,
    ready: () => Promise.allSettled(images.map(image => image.decode())),
  }
}
