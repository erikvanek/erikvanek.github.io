// The partner strip on phones loops both ways. Hidden copies of the logos sit
// before and after the real ones, and the strip opens on the real set. Once a
// swipe settles inside a copy, the strip jumps by one set to the same picture
// in the real logos, so there is always more to swipe. Desktop shows the row
// as it is and hides the copies.
const strip = document.querySelector('.partner-strip')
const originals = [...strip.children]
const copy = () =>
  originals.map((item) => {
    const clone = item.cloneNode(true)
    clone.dataset.clone = ''
    clone.setAttribute('aria-hidden', 'true')
    clone.querySelector('a').tabIndex = -1
    return clone
  })
strip.prepend(...copy())
strip.append(...copy())

const loops = () => getComputedStyle(strip).overflowX === 'auto'
// The width of one set: from the first copied logo to the first real one.
const set = () => originals[0].offsetLeft - strip.children[0].offsetLeft
const jump = (left) => strip.scrollTo({ left, behavior: 'instant' })

if (loops()) jump(set())

let settle
strip.addEventListener(
  'scroll',
  () => {
    clearTimeout(settle)
    settle = setTimeout(() => {
      if (!loops()) return
      const width = set()
      if (strip.scrollLeft < width / 2) jump(strip.scrollLeft + width)
      else if (strip.scrollLeft >= width * 1.5) jump(strip.scrollLeft - width)
    }, 150)
  },
  { passive: true },
)
