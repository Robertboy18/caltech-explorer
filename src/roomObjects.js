// The solo build never loads the room connection or its state. Cached
// interiors consult this live binding when the visitor interacts.
export let roomObjects
export function useRoomObjects(controller) {
  roomObjects = controller
}
