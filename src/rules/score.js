// The two banks share a six-bit XOR bus. Left outputs feed the right gates.
export const scoreboard = (left, right) => [left & 63, (left ^ right) & 63]
export const wired = (left, right) =>
  scoreboard(left, right).join(',') === '38,9'
