// The little of the DOM the match's cards and buttons use, for node tests.
const camel = (name) => name.toUpperCase()

export function fakeDoc() {
  const doc = { activeElement: null }

  class Node {
    constructor(tag) {
      Object.assign(this, {
        tagName: camel(tag), children: [], attributes: {}, hidden: false, className: '', id: '',
        parent: null, ownerDocument: doc, own: '', captured: [],
        style: {},
      })
    }
    append(...nodes) {
      for (const node of nodes) {
        const child = typeof node === 'string' ? Object.assign(new Node('#text'), { own: node }) : node
        child.remove()
        child.parent = this
        this.children.push(child)
      }
    }
    replaceChildren(...nodes) {
      for (const child of [...this.children]) child.remove()
      this.own = ''
      this.append(...nodes)
    }
    remove() {
      if (!this.parent) return
      this.parent.children = this.parent.children.filter((c) => c !== this)
      this.parent = null
    }
    contains(node) {
      return node === this || this.children.some((c) => c.contains(node))
    }
    setAttribute(name, value) {
      this.attributes[name] = String(value)
    }
    getAttribute(name) {
      return this.attributes[name] ?? null
    }
    get textContent() {
      return this.own + this.children.map((c) => c.textContent).join('')
    }
    set textContent(text) {
      this.replaceChildren()
      this.own = String(text)
    }
    get classList() {
      const names = () => this.className.split(' ').filter(Boolean)
      return {
        add: (n) => (this.className = [...new Set([...names(), n])].join(' ')),
        remove: (n) => (this.className = names().filter((x) => x !== n).join(' ')),
        contains: (n) => names().includes(n),
        toggle: (n, on) => (on ? this.classList.add(n) : this.classList.remove(n)),
      }
    }
    focus() {
      doc.activeElement = this
    }
    blur() {
      if (doc.activeElement === this) doc.activeElement = null
    }
    setPointerCapture(id) {
      this.captured.push(id)
    }
    getBoundingClientRect() {
      return { left: 0, top: 0, width: 60, height: 60 }
    }
  }

  doc.createElement = (tag) => new Node(tag)
  doc.body = new Node('body')
  return doc
}

export function fakeRoot() {
  const doc = fakeDoc()
  const root = doc.createElement('div')
  doc.body.append(root)
  return root
}

export const all = (node) => [node, ...node.children.flatMap(all)]
export const find = (root, test) => all(root).find(test)
export const byId = (root, id) => find(root, (n) => n.id === id)
export const button = (root, text) => find(root, (n) => n.tagName === 'BUTTON' && n.textContent === text)
/** Whether a node and everything holding it is showing. */
export const showing = (node) => Boolean(node) && !node.hidden && (!node.parent || showing(node.parent))

/** A keyboard or pointer event that records what was done with it. */
export function event(more = {}) {
  const e = {
    repeat: false, prevented: false, stopped: false, detail: 0,
    preventDefault: () => (e.prevented = true),
    stopPropagation: () => (e.stopped = true),
    ...more,
  }
  return e
}

export const click = (node) => node.onclick(event())
export const finger = (id = 1, x = 30, y = 30) => event({ pointerId: id, clientX: x, clientY: y, detail: 1 })
