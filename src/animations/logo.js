import markup from './logo.svg?raw'

// Original geometry and frame calculation from mebelny-dvor-motion-final-fixed.html.
// Scope each lookup to this instance and drive the same render(t) without the preview controls.
export function createLogo(stage) {
  stage.innerHTML = markup
  const svg = stage.querySelector('svg')

  const $ = (id) => svg.querySelector('#' + id),
    clamp = (x) => Math.max(0, Math.min(1, x)),
    ease = (x) => {
      x = clamp(x)
      return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2
    },
    out = (x) => 1 - Math.pow(1 - clamp(x), 3),
    smooth = (x) => {
      x = clamp(x)
      return x * x * (3 - 2 * x)
    }
  const ends = [
    [
      [59.5617, 0.591797],
      [0, 39.1911],
      [0, 124],
      [7.88464, 124],
      [67.4463, 85.4002],
      [67.4463, 0.591797],
    ],
    [
      [87.8777, 0.591797],
      [54.1797, 39.1911],
      [54.1797, 124],
      [62.0643, 124],
      [95.8126, 85.4002],
      [95.8126, 0.591797],
    ],
    [
      [115.908, 0.591797],
      [108.023, 39.1911],
      [108.023, 124],
      [115.908, 124],
      [123.793, 85.4002],
      [123.793, 0.591797],
    ],
  ]
  const cfg = {
    a: 1350,
    p: 275,
    b: 1150,
    q: 150,
    c: 1150,
    r: 0,
    d: 1150,
    ps: 100,
    ts: 100,
    delay: 250,
    offset: 23,
  }
  function timings() {
    let a = cfg.a / 1000,
      b = cfg.b / 1000,
      c = cfg.c / 1000,
      d = cfg.d / 1000,
      B = a + cfg.p / 1000,
      C = B + b + cfg.q / 1000,
      D = C + c + cfg.r / 1000
    return {
      a,
      b,
      c,
      d,
      B,
      C,
      D,
      total: D + d,
      ps: Math.min(cfg.ps / 1000, a * 0.45),
      ts: Math.min(cfg.ts / 1000, d * 0.45),
      delay: Math.min(cfg.delay / 1000, d * 0.45),
    }
  }
  const expo = (x) => {
    x = clamp(x)
    return x === 1 ? 1 : 1 - 2 ** (-10 * x)
  }
  function render(t) {
    let k = timings(),
      m = expo((t - k.B) / k.b),
      s = expo((t - k.D) / k.d),
      f = 1 - expo((t - k.C) / k.c)
    $('mark').setAttribute(
      'transform',
      `translate(${(1 - s) * (151.5 - (91.67735 * (1 - m) + 61.8965 * m))} 0)`,
    )
    ends.forEach((b, i) => {
      let x = b[0][0],
        r = b[5][0],
        y = b[0][1],
        h = b[4][1],
        a = [
          [x, y],
          [x, y],
          [x, 124],
          [r, 124],
          [r, 124],
          [r, y],
        ],
        d = a
          .map((v, j) => v.map((n, k) => n + (b[j][k] - n) * m).join(' '))
          .join('L')
      d = 'M' + d + 'Z'
      let p = $('p' + i),
        q = $('clip' + i),
        v = expo((t - i * k.ps) / (k.a - 2 * k.ps))
      p.setAttribute('d', d)
      q.setAttribute('d', d)
      $('r' + i).setAttribute('y', 124 - 126 * v)
      $('r' + i).setAttribute('height', 126 * v)
      p.setAttribute('fill-opacity', f)
      p.setAttribute('fill', '#FFFFFF')
    })
    ;[0, 1].forEach((i) => {
      let v = expo((t - k.D - k.delay - i * k.ts) / (k.d - k.delay - k.ts))
      $('t' + i).setAttribute(
        'transform',
        `translate(0 ${cfg.offset * (1 - v)})`,
      )
    })
  }
  const duration = timings().total
  let raf
  function stop() {
    cancelAnimationFrame(raf)
  }
  function play(onComplete) {
    stop()
    let started
    function frame(now) {
      started ??= now
      const elapsed = (now - started) / 1000
      render(Math.min(elapsed, duration))
      if (elapsed < duration) raf = requestAnimationFrame(frame)
      else onComplete()
    }
    raf = requestAnimationFrame(frame)
  }
  return { play, stop, reset: () => render(0), finish: () => render(duration) }
}
