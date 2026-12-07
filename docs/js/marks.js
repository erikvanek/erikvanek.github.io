// The closing line's marker underline draws once the closing line has stayed
// in view a while, so the reader is there to see it, and only once
// (src/styles/blocks/marks.css). Without this script it is simply there,
// already drawn.
const DWELL = 2000 // ms in view before the pen moves; scrolling past does not count
const marks = document.querySelectorAll('.mark-scribble')
if (marks.length && 'IntersectionObserver' in window) {
  document.documentElement.classList.add('marks-ready')
  const waiting = new Map()
  const seen = new IntersectionObserver(
    (entries) => {
      for (const { target, isIntersecting } of entries) {
        clearTimeout(waiting.get(target))
        if (!isIntersecting) continue
        waiting.set(
          target,
          setTimeout(() => {
            target.classList.add('is-seen')
            seen.unobserve(target)
          }, DWELL),
        )
      }
    },
    { rootMargin: '0px 0px -20% 0px' }, // a fifth of the screen up, where the eye is
  )
  for (const mark of marks) seen.observe(mark)
}
