import { planner } from './search.js'

let search
self.onmessage = ({ data }) => {
  if (data.links) {
    search = planner(data.links, data.paths)
    return
  }
  const { id, args } = data
  self.postMessage({ id, line: search(...args) })
}
