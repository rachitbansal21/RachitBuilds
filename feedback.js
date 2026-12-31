// Both modes prepare a public GitHub draft. The visitor chooses whether to post.
(() => {
  const form = document.querySelector('#feedback')
  const {topic, rating, subject, size, comment} = form.elements
  const tabs = [...document.querySelectorAll('[data-kind]')]
  const status = document.querySelector('#feedback-status')
  const prompt = document.querySelector('#prompt')
  const drafts = {feedback:'', request:''}
  let mode
  const item = new URLSearchParams(location.search).get('item')
  if ([...topic.options].some(o => o.value === item)) topic.value = item
  const group = document.createElement('fieldset')
  group.className = 'stars'
  group.innerHTML = '<legend>Rating (optional)</legend>'
  const output = document.createElement('output')
  const reset = document.createElement('button')
  reset.type = 'button'
  reset.className = 'plain'
  reset.textContent = 'Clear rating'
  reset.onclick = () => { group.querySelectorAll('input').forEach(x => x.checked = false); paint(0) }
  function paint(n) {
    output.textContent = n ? n + ' / 5' : ''
    reset.hidden = !n
    rating.value = output.textContent
    ;[...group.querySelectorAll('label')].forEach((l,i) => l.classList.toggle('filled',i<n))
  }
  for (let i=1; i<=5; i++) {
    const label = document.createElement('label')
    label.innerHTML = '<input class="sr" type="radio" name="stars" value="'+i+'" aria-label="'+i+' out of 5"><span aria-hidden="true">★</span>'
    label.onchange = () => paint(i)
    group.append(label)
  }
  group.append(output,reset)
  rating.parentNode.after(group)
  rating.parentNode.hidden = true
  paint(0)
  const warning = status.textContent
  function clear(field) {
    field.removeAttribute('aria-invalid')
    field.classList.remove('bad')
    status.textContent = warning
  }
  function sync() {
    if (mode) drafts[mode] = comment.value
    mode = location.hash === '#request' ? 'request' : 'feedback'
    const request = mode === 'request'
    tabs.forEach(t => t.setAttribute('aria-pressed',String(t.dataset.kind === mode)))
    subject.parentElement.hidden = size.parentElement.hidden = !request
    topic.parentElement.hidden = group.hidden = request
    subject.required = request
    comment.value = drafts[mode]
    clear(subject); clear(comment)
    prompt.textContent = request ? 'What does it need to do?' : 'Your feedback'
    comment.placeholder = request ? 'How would you use it? What does it need to fit?' : 'What worked? What could I improve?'
  }
  tabs.forEach(b => b.onclick = () => {
    history.replaceState(null, '', b.dataset.kind === 'request' ? '#request' : location.pathname+location.search)
    sync()
  })
  addEventListener('hashchange', sync)
  for (const field of [subject,comment]) field.oninput = () => clear(field)
  form.onsubmit = event => {
    event.preventDefault()
    const request = mode === 'request'
    for (const field of request ? [subject,comment] : [comment]) {
      if (!field.value.trim()) {
        field.setAttribute('aria-invalid','true')
        field.classList.add('bad')
        status.textContent = (field===subject ? 'Give your design a short title. ' : 'Add a description first. ') + warning
        field.focus()
        return
      }
    }
    const title = request ? 'Design request: '+ subject.value.trim() : topic.selectedOptions[0].textContent + ' feedback'
    const prefix = request ? (size.value.trim() ? 'Dimensions: '+size.value.trim() : '') : (rating.value ? 'Rating: '+rating.value : '')
    const body = [prefix,comment.value.trim()].filter(Boolean).join('\n\n')
    location.assign('https://github.com/rachitbansal21/RachitBuilds/issues/new?' + new URLSearchParams({title,body}))
  }
  sync()
  form.hidden = tabs[0].parentElement.hidden = false
})()
