// About: click the photo for the next one. Inside CandyBot: three stages, each with a photo or a video.
(() => {
const about = document.querySelector('.next-photo')
if (about) {
  const photos = [['rov-claw/assets/claw.jpg', 'ROV claw'], ['flashlight/assets/flashlight-actual.webp', 'WALL-E flashlight'], ['candybot/assets/IMG_2439.jpg', 'CandyBot'], ['frames/assets/printed.jpg', 'Mom frame'], ['candybot/assets/IMG_2442.jpg', 'Coin detector'], ['mousetrap/assets/prototype.webp', 'Humane mousetrap'], ['frames/assets/back.jpg', 'Engraved message']]
  const img = about.querySelector('img'); let i = 0
  about.onclick = () => {
    i = (i + 1) % photos.length
    const next = () => { img.src = '../' + photos[i][0]; img.alt = photos[i][1]; about.querySelector('span').textContent = photos[i][1] + ' (click for the next photo)' }
    if (window.rbPaused) return next()
    img.animate([{transform: 'perspective(900px) rotateY(0)'}, {transform: 'perspective(900px) rotateY(90deg)'}], 180).onfinish = () => { next(); img.animate([{transform: 'perspective(900px) rotateY(-90deg)'}, {transform: 'perspective(900px) rotateY(0)'}], 220) }
  }
}
const story = document.querySelector('.inside')
if (!story) return
const steps = [...story.querySelectorAll('.rb-steps button')], picture = story.querySelector('img'), video = story.querySelector('video')
const shots = [['IMG_2442', 'Coin holder and sound sensor'], ['IMG_2443', 'Printed dispenser and stepper motor'], ['IMG_2439', 'CandyBot, CAD animation']]
steps.forEach((b, i) => { b.onclick = () => {
  steps.forEach((s, n) => s.setAttribute('aria-pressed', String(n === i)))
  picture.hidden = i === 2; video.hidden = i !== 2
  picture.src = 'assets/' + shots[i][0] + '.jpg'; picture.alt = shots[i][1]; story.querySelector('figcaption').textContent = shots[i][1]
  if (i === 2 && !window.rbPaused) video.play().catch(() => {}); else video.pause()
} })
})()
