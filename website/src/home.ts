const byId = (id: string) => document.getElementById(id)!
const button = (id: string) => byId(id) as HTMLButtonElement
const dialog = document.querySelector("dialog")!
const narrow = matchMedia("(max-width:767px)")
function sidebar(open: boolean) {
  document.body.classList.toggle("closed", !open)
  button("toggle").setAttribute("aria-expanded", String(open))
}
const toggle = () => sidebar(document.body.classList.contains("closed"))
sidebar(!narrow.matches)
narrow.onchange = () => sidebar(!narrow.matches)
button("toggle").onclick = toggle
button("shade").onclick = () => sidebar(false)
const input = document.querySelector("input")!
const select = document.querySelector("select")!
const rows = Array.from(document.querySelectorAll<HTMLButtonElement>(".group button"))
function filter() {
  const query = input.value.trim().toLowerCase()
  input.placeholder = "Search sessions" + (select.value ? " in " + select.value : "")
  for (const row of rows) {
    row.hidden =
      !!(select.value && row.dataset.project !== select.value) ||
      !row.querySelector("b")!.textContent!.toLowerCase().includes(query)
  }
  document
    .querySelectorAll<HTMLElement>(".group")
    .forEach((group) => (group.hidden = !group.querySelector("button:not([hidden])")))
  byId("empty").hidden = rows.some((r) => !r.hidden)
}
select.onchange = input.oninput = filter
const stack = ["home"]
let pos = 0
const field = document.querySelector("textarea")!
const drafts = new Map<string, string>()
field.oninput = () => drafts.set(stack[pos], field.value)
function show() {
  const id = stack[pos]
  const home = id === "home"
  if (narrow.matches) sidebar(false)
  dialog.close()
  byId("library").hidden = !home
  byId("conversation").hidden = home
  button("back").disabled = pos === 0
  button("forward").disabled = pos === stack.length - 1
  document
    .querySelectorAll("#recent button")
    .forEach((b) => b.classList.toggle("active", b.getAttribute("data-id") === id))
  if (home) return
  const row = rows.find((r) => r.dataset.id === id)
  byId("title").textContent = row?.querySelector("b")?.textContent ?? "New conversation"
  byId("prompt").textContent = row?.dataset.prompt ?? ""
  byId("reply").textContent = row?.dataset.answer ?? ""
  field.value = drafts.get(id) ?? ""
  if (!row) field.focus()
}
function visit(id: string) {
  if (stack[pos] !== id) stack.splice(++pos, Infinity, id)
  show()
}
button("back").onclick = () => {
  if (pos > 0) {
    pos--
    show()
  }
}
button("forward").onclick = () => {
  if (pos < stack.length - 1) {
    pos++
    show()
  }
}
button("home").onclick = button("return").onclick = () => visit("home")
button("find").onclick = button("lookup").onclick = () => {
  visit("home")
  input.focus()
  input.select()
}
button("change").onclick = () => {
  dialog.close()
  toggle()
}
let count = 0
document
  .querySelectorAll<HTMLButtonElement>("[data-new]")
  .forEach((b) => (b.onclick = () => visit("draft" + ++count)))
document
  .querySelectorAll<HTMLButtonElement>("[data-id]")
  .forEach((b) => (b.onclick = () => visit(b.dataset.id!)))
document.querySelectorAll<HTMLButtonElement>("[data-dialog]").forEach(
  (b) =>
    (b.onclick = () => {
      dialog.querySelectorAll("section").forEach((panel) => (panel.hidden = panel.id !== b.dataset.dialog))
      dialog.showModal()
    }),
)
button("appearance").onclick = () => {
  if (window.parent !== window) {
    window.parent.postMessage("theme", location.origin)
    return
  }
  const root = document.documentElement
  root.dataset.theme = root.dataset.theme === "light" ? "dark" : "light"
  try {
    localStorage.setItem("vulcan-theme", root.dataset.theme)
  } catch {}
}
const recent = byId("recent")
const original = Array.from(recent.children)
let alphabetical = false
button("sort").onclick = () => {
  alphabetical = !alphabetical
  button("sort").setAttribute("aria-pressed", String(alphabetical))
  recent.replaceChildren(
    ...(alphabetical ? [...original].sort((a, b) => a.textContent!.localeCompare(b.textContent!)) : original),
  )
}
document.onkeydown = (e) => {
  if (dialog.open) return
  if (e.key === "Escape") {
    if (parent !== window) parent.postMessage("escape", location.origin)
    if (narrow.matches && !document.body.classList.contains("closed")) sidebar(false)
    else if (stack[pos] !== "home") visit("home")
    else {
      input.value = ""
      select.value = ""
      filter()
    }
  }
  if ((e.metaKey || e.ctrlKey) && e.key === "k") {
    e.preventDefault()
    button("find").click()
  }
  if (
    ["ArrowUp", "ArrowDown"].includes(e.key) &&
    (e.target === input || rows.includes(e.target as HTMLButtonElement))
  ) {
    const visible = rows.filter((r) => !r.hidden)
    const next = visible.indexOf(e.target as HTMLButtonElement) + (e.key === "ArrowDown" ? 1 : -1)
    e.preventDefault()
    ;(visible[next] ?? input).focus()
  }
}

function samples(on: boolean) {
  document.body.classList.toggle("fresh", !on)
  input.value = ""
  select.value = ""
  filter()
  visit("home")
  if (parent !== window) parent.postMessage(on ? "loaded" : "empty", location.origin)
}
input.addEventListener("input", () => {
  if (input.value && document.body.classList.contains("fresh")) {
    document.body.classList.remove("fresh")
    if (parent !== window) parent.postMessage("loaded", location.origin)
  }
})
select.addEventListener("change", () => {
  document.body.classList.remove("fresh")
  if (parent !== window) parent.postMessage("loaded", location.origin)
})
for (const id of ["min", "max", "exit"])
  button(id).onclick = () => {
    if (parent !== window) parent.postMessage(id, location.origin)
    else if (id === "max") toggle()
    else location.assign("/#desktop")
  }
window.addEventListener("message", (e) => {
  if (e.origin !== location.origin || e.source !== parent) return
  if (e.data === "samples") samples(document.body.classList.contains("fresh"))
  if (e.data === "dark" || e.data === "light") document.documentElement.dataset.theme = e.data
})
