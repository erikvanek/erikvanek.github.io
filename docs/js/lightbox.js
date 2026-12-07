// Articles: a tap or click on a photo opens it large over a dimmed page, with
// its caption and credit (src/styles/blocks/lightbox.css). Esc, the Close
// button, a tap beside the picture or the back gesture close it; arrow keys,
// the arrow buttons and a sideways swipe move through the article's photos,
// stopping at the first and the last. Focus returns to the photo last shown.
//
// Every <img> in an article's figures takes part, except one that already
// links somewhere (a cover linking to its study) and any figure marked
// data-lightbox="off". Without this script the photos stay as they are.
;(() => {
  const script = document.currentScript
  const t = script.dataset
  const images = [...document.querySelectorAll('.prose figure:not([data-lightbox="off"]) img')].filter(
    (img) => !img.closest('a'),
  )
  if (!images.length || !('showModal' in HTMLDialogElement.prototype)) return

  const SWIPE = 50 // px sideways before a swipe counts

  // The dialog, built once and refilled for every photo.
  const dialog = document.createElement('dialog')
  dialog.className = 'lightbox'
  dialog.tabIndex = -1 // focus lands on the dialog, so no control lights up before it is reached
  dialog.innerHTML = `
    <figure class="lightbox-figure">
      <img class="lightbox-image" alt="">
      <figcaption class="lightbox-caption"></figcaption>
    </figure>
    <div class="lightbox-controls">
      <div class="lightbox-step">
        <button class="lightbox-button" type="button" data-step="-1" aria-label="${t.previous}">
          <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M10 2 4 8l6 6"/></svg>
        </button>
        <span class="lightbox-count" aria-hidden="true"></span>
        <button class="lightbox-button" type="button" data-step="1" aria-label="${t.next}">
          <svg viewBox="0 0 16 16" aria-hidden="true"><path d="m6 2 6 6-6 6"/></svg>
        </button>
      </div>
      <button class="lightbox-button lightbox-close" type="button">
        <svg viewBox="0 0 14 14" aria-hidden="true"><path d="M1 1L13 13M13 1L1 13"/></svg>
        ${t.close}
      </button>
    </div>
    <p class="visually-hidden" aria-live="polite"></p>`
  document.body.append(dialog)

  const big = dialog.querySelector('.lightbox-image')
  const caption = dialog.querySelector('.lightbox-caption')
  const count = dialog.querySelector('.lightbox-count')
  const status = dialog.querySelector('[aria-live]')
  if (images.length < 2) dialog.querySelector('.lightbox-step').hidden = true

  let current = 0
  let fromHistory = false

  const steps = [...dialog.querySelectorAll('[data-step]')]

  const show = (index) => {
    if (index < 0 || index >= images.length) return
    current = index
    const img = images[current]
    big.src = img.currentSrc || img.src
    big.alt = img.alt
    if (img.width && img.height) {
      big.width = img.naturalWidth || img.width
      big.height = img.naturalHeight || img.height
    }
    const source = img.closest('figure').querySelector('figcaption')
    caption.innerHTML = source ? source.innerHTML : ''
    caption.hidden = !source
    count.textContent = `${current + 1} / ${images.length}`
    status.textContent = t.position.replace('{n}', current + 1).replace('{total}', images.length)
    // An arrow with nowhere to go dims; if it held focus, the other arrow takes it.
    for (const step of steps) {
      const target = current + Number(step.dataset.step)
      const dead = target < 0 || target >= images.length
      if (dead && document.activeElement === step) steps.find((other) => other !== step).focus()
      step.disabled = dead
    }
  }

  const open = (index) => {
    show(index)
    dialog.showModal()
    dialog.focus()
    // The back gesture closes the photo rather than leaving the article.
    history.pushState({ lightbox: true }, '')
  }

  // Each photo becomes a button, so a keyboard reaches it too.
  images.forEach((img, index) => {
    const button = document.createElement('button')
    button.type = 'button'
    button.className = 'lightbox-trigger'
    button.setAttribute('aria-haspopup', 'dialog')
    button.setAttribute('aria-label', `${t.enlarge}: ${img.alt}`)
    img.replaceWith(button)
    button.append(img)
    // The cue in the corner, so a phone reader knows the photo opens.
    button.insertAdjacentHTML(
      'beforeend',
      '<span class="lightbox-cue" aria-hidden="true"><svg viewBox="0 0 16 16"><path d="M10 2h4v4M14 2 9 7M6 14H2v-4M2 14l5-5"/></svg></span>',
    )
    button.addEventListener('click', () => open(index))
  })

  dialog.addEventListener('close', () => {
    if (!fromHistory && history.state?.lightbox) history.back()
    fromHistory = false
    images[current].parentElement.focus()
  })
  addEventListener('popstate', () => {
    if (!dialog.open) return
    fromHistory = true
    dialog.close()
  })

  dialog.addEventListener('click', (event) => {
    const step = event.target.closest('[data-step]')
    if (step) return show(current + Number(step.dataset.step))
    if (event.target.closest('.lightbox-close')) return dialog.close()
    // A tap on the dim around the picture, not on the picture, its caption or a control.
    if (!event.target.closest('.lightbox-image, .lightbox-caption, .lightbox-controls')) dialog.close()
  })
  dialog.addEventListener('keydown', (event) => {
    if (images.length < 2) return
    if (event.key === 'ArrowLeft') show(current - 1)
    else if (event.key === 'ArrowRight') show(current + 1)
  })

  // A swipe that goes more sideways than down moves on; a pinch is left alone.
  let start = null
  dialog.addEventListener(
    'touchstart',
    (event) => {
      start = event.touches.length === 1 ? { x: event.touches[0].clientX, y: event.touches[0].clientY } : null
    },
    { passive: true },
  )
  dialog.addEventListener(
    'touchend',
    (event) => {
      if (!start || images.length < 2 || visualViewport?.scale > 1) return
      const dx = event.changedTouches[0].clientX - start.x
      const dy = event.changedTouches[0].clientY - start.y
      start = null
      if (Math.abs(dx) > SWIPE && Math.abs(dx) > Math.abs(dy)) show(current + (dx < 0 ? 1 : -1))
    },
    { passive: true },
  )
})()
