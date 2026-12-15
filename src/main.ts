const find = <T extends HTMLElement = HTMLElement>(selector: string) => document.querySelector<T>(selector)!
const motion = matchMedia('(prefers-reduced-motion: reduce)')
const header = find('#header')
const menu = find<HTMLButtonElement>('.menu-button')
const links = [...document.querySelectorAll<HTMLAnchorElement>('#nav a')]
const sections = links.map(link => find(link.hash))

function setMenu(open: boolean) {
  menu.setAttribute('aria-expanded', String(open))
  menu.setAttribute('aria-label', open ? 'Закрыть меню' : 'Открыть меню')
}

menu.onclick = () => setMenu(menu.ariaExpanded !== 'true')
header.addEventListener('click', event => {
  if ((event.target as Element).closest('a')) setMenu(false)
})
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && menu.ariaExpanded === 'true') {
    setMenu(false)
    menu.focus()
  }
})
document.addEventListener('focusin', event => {
  if (!header.contains(event.target as Element)) setMenu(false)
})
matchMedia('(max-width: 900px)').onchange = () => setMenu(false)

function syncHeader() {
  header.classList.toggle('scrolled', window.scrollY > 50)
  const atBottom = innerHeight + scrollY >= document.documentElement.scrollHeight - 2
  const current = atBottom ? sections.length - 1 : sections.findLastIndex(section =>
    section.getBoundingClientRect().top <= innerHeight * 0.32)
  links.forEach((link, index) => {
    if (current === index) link.setAttribute('aria-current', 'location')
    else link.removeAttribute('aria-current')
  })
}
syncHeader()
window.addEventListener('scroll', syncHeader, { passive: true })
window.addEventListener('resize', syncHeader)
find('#year').textContent = String(new Date().getFullYear())

const appear = new IntersectionObserver(entries => {
  entries.forEach(entry => {
    if (!entry.isIntersecting) return
    entry.target.classList.add('visible')
    appear.unobserve(entry.target)
  })
}, { threshold: .08 })
document.querySelectorAll('[data-appear]').forEach(element => appear.observe(element))
document.documentElement.classList.add('js')

// A manual pause takes precedence over visibility changes.
const intro = find<HTMLVideoElement>('#intro')
const play = find<HTMLButtonElement>('#playback')
const sound = find<HTMLButtonElement>('#sound')
const progress = document.querySelector<SVGElement>('.progress')!
let progressFrame = 0
const player = find<HTMLVideoElement>('#reel video')
let manualPause = motion.matches
let onScreen = true

function syncPlayback() {
  if (manualPause || !onScreen || document.hidden || document.querySelector('dialog[open]')) {
    intro.pause()
    return
  }
  intro.play().catch(() => {
    // An autoplay policy can require a second attempt from a user gesture.
    if (intro.paused) updateButtons()
  })
}

function updateButtons() {
  const muted = intro.muted
  sound.classList.toggle('audible', !intro.paused && !muted)
  sound.setAttribute('aria-label', muted ? 'Включить звук' : 'Выключить звук')
  find('.sound-title').textContent = muted ? 'Звук выкл.' : 'Звук вкл.'
  play.setAttribute('aria-label', intro.paused ? 'Воспроизвести фон' : 'Поставить фон на паузу')
  play.querySelector('use')!.setAttribute('href', intro.paused ? '#play' : '#pause')
}

function drawProgress() {
  if (intro.duration) progress.style.strokeDashoffset = String(1 - intro.currentTime / intro.duration)
  if (!intro.paused) progressFrame = requestAnimationFrame(drawProgress)
}

if (intro.canPlayType('video/mp4')) find('.controls').hidden = false
intro.addEventListener('error', () => { find('.controls').hidden = true })
intro.addEventListener('play', () => { updateButtons(); drawProgress() })
intro.addEventListener('pause', () => { cancelAnimationFrame(progressFrame); updateButtons() })
intro.addEventListener('volumechange', updateButtons)
play.onclick = () => {
  manualPause = !intro.paused
  syncPlayback()
}
sound.onclick = () => {
  intro.muted = !intro.muted
  if (!intro.muted) {
    manualPause = false
    syncPlayback()
  }
}
new IntersectionObserver(([entry]) => {
  onScreen = entry.isIntersecting
  syncPlayback()
}).observe(intro)
motion.onchange = event => {
  manualPause = event.matches
  syncPlayback()
}
document.addEventListener('visibilitychange', syncPlayback)

function show(dialog: HTMLDialogElement) {
  dialog.showModal()
  syncPlayback()
}
document.querySelectorAll('dialog').forEach(dialog => {
  dialog.addEventListener('click', event => {
    if ((event.target as Element).closest('.close')) dialog.close()
    if (event.target !== dialog) return
    const box = dialog.getBoundingClientRect()
    if (event.clientX < box.left || event.clientX > box.right ||
        event.clientY < box.top || event.clientY > box.bottom) dialog.close()
  })
  dialog.addEventListener('close', () => {
    if (dialog.id === 'reel') player.pause()
    syncPlayback()
  })
})
find('.reel-link').onclick = event => {
  event.preventDefault()
  show(find('#reel'))
  player.currentTime = 0
  player.play().catch(() => { /* Keep native controls available. */ })
}

const gallery = find<HTMLDialogElement>('#gallery')
const galleryImage = find<HTMLImageElement>('#gallery-image')
const cards = [...document.querySelectorAll<HTMLAnchorElement>('[data-project]')]
const projects = [
  { meta: 'Студия НТВ · 2014', extra: [['lighting', 'Световые конструкции в студии НТВ']] },
  { meta: 'Концерт «В жизни раз бывает 60» · 2014', extra: [
    ['stage', 'Сборка декораций под аркой сцены'],
    ['rehearsal', 'Сцена и рояль во время подготовки концерта'],
  ] },
  { meta: 'Оформление Тверской улицы · 2016', extra: [] },
]
const photos = projects.flatMap(({ meta, extra }, project) => {
  const card = cards[project]
  const cover = card.querySelector('img')!
  const title = card.querySelector('h3')!.textContent
  const images = [[cover.src, cover.alt], ...extra.map(([src, alt]) => ['./media/' + src + '.webp', alt])]
  return images.map(([src, alt]) => ({ project, title, meta, src, alt }))
})
let index = 0
function changePhoto(next: number) {
  index = (next + photos.length) % photos.length
  const photo = photos[index]
  galleryImage.src = photo.src
  galleryImage.alt = photo.alt
  find('#gallery-meta').textContent = photo.meta
  find('#gallery-title').textContent = photo.title
  find('#gallery-position').textContent = (index + 1) + ' / ' + photos.length
  if (!motion.matches) galleryImage.animate([{ opacity: .25 }, { opacity: 1 }], 280)
}
cards.forEach((card, project) => {
  card.onclick = event => {
    event.preventDefault()
    changePhoto(photos.findIndex(photo => photo.project === project))
    show(gallery)
  }
})
find('#next').onclick = () => changePhoto(index + 1)
find('#prev').onclick = () => changePhoto(index - 1)
gallery.onkeydown = event => {
  if (event.key === 'ArrowRight') changePhoto(index + 1)
  if (event.key === 'ArrowLeft') changePhoto(index - 1)
}
let touchX = 0
galleryImage.ontouchstart = event => { touchX = event.touches[0].clientX }
galleryImage.ontouchend = event => {
  const dx = event.changedTouches[0].clientX - touchX
  if (Math.abs(dx) > 50) changePhoto(index - Math.sign(dx))
}

const brief = find<HTMLDialogElement>('#brief')
const format = find<HTMLSelectElement>('#format')
const message = find<HTMLTextAreaElement>('#message')
const form = find<HTMLFormElement>('#brief form')
const copy = find<HTMLButtonElement>('#copy')
document.querySelectorAll<HTMLElement>('[data-brief]').forEach(link => {
  link.onclick = event => {
    event.preventDefault()
    show(brief)
  }
})
message.oninput = () => message.setCustomValidity(message.value.trim() ? '' : 'Добавьте описание задачи')
form.onsubmit = event => {
  event.preventDefault()
  const subject = encodeURIComponent('Проект — ' + format.value)
  location.href = 'mailto:mail@basebeauty.ru?subject=' + subject + '&body=' + encodeURIComponent(message.value.trim())
}
let reset: number
copy.onclick = async () => {
  if (!form.reportValidity()) return
  clearTimeout(reset)
  try {
    await navigator.clipboard.writeText(format.value + '\n\n' + message.value.trim())
    copy.textContent = 'Скопировано'
  } catch {
    message.select()
    copy.textContent = 'Скопируйте выделенное'
  }
  reset = window.setTimeout(() => { copy.textContent = 'Скопировать текст' }, 3000)
}
