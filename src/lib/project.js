export const refLetter = (index) => String.fromCharCode(65 + index)

// Opens the demo from any empty area of a project block; links, buttons and
// the specs toggle keep their own behavior.
export const openDemo = (project) => (event) => {
  if (event.target.closest('a, button, details')) return
  window.open(project.demoUrl, '_blank', 'noopener,noreferrer')
}
