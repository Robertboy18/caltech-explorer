export const puzzles = [
  {
    house: 'Fleming',
    stop: 11,
    goal: 'Light every window. A switch flips its own light and the next one to the right.',
    initial: [0, 1, 1, 0, 1],
    target: [1, 1, 1, 1, 1],
  },
  {
    house: 'Dabney',
    stop: 12,
    goal: 'Match the five dials to the first five digits of π. A click adds one to that dial and its right neighbor, wrapping at 10.',
    initial: [2, 0, 4, 0, 3],
    target: [3, 1, 4, 1, 5],
  },
  {
    house: 'Blacker',
    stop: 13,
    goal: 'Align all five arrows north. Each click turns that arrow and its two neighbors a quarter turn clockwise. The ends connect.',
    initial: [3, 2, 3, 3, 0],
    target: [0, 0, 0, 0, 0],
  },
]
export function press(stage, a, i) {
  return a.map((v, j) => {
    const hit =
      j === i ||
      j === i + 1 ||
      (stage === 2 && ((i + 4) % 5 === j || (i + 1) % 5 === j))
    return (v + Number(hit)) % [2, 10, 4][stage]
  })
}
export const solved = (stage, a) => a.join() === puzzles[stage].target.join()
