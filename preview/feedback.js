// Opens a filled-in GitHub issue. Nothing is sent until the visitor posts it there.
(() => {
const form = document.getElementById('feedback'), box = form.elements.comment, say = document.getElementById('feedback-status')
const item = new URLSearchParams(location.search).get('item')
if ([...form.elements.topic.options].some(o => o.value === item)) form.elements.topic.value = item
box.oninput = () => { box.removeAttribute('aria-invalid'); box.classList.remove('bad') }
form.onsubmit = e => {
  e.preventDefault()
  const text = box.value.trim(), rating = form.elements.rating.value
  if (!text) { box.setAttribute('aria-invalid', 'true'); box.classList.add('bad'); say.textContent = 'Write something first, then continue.'; box.focus(); return }
  const title = form.elements.topic.selectedOptions[0].textContent + ' feedback'
  location.assign('https://github.com/rachitbansal21/RachitBuilds/issues/new?' + new URLSearchParams({title, body: (rating ? 'Rating: ' + rating + '\n\n' : '') + text}))
}
})()
