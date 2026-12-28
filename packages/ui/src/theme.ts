export const themes = [
  { value: 'light', title: 'Claro' },
  { value: 'dark', title: 'Escuro' },
  { value: 'dracula', title: 'Dracula' },
] as const

export type Theme = (typeof themes)[number]['value']

export function applyTheme(element: HTMLElement, theme: Theme) {
  element.dataset.theme = theme
}

export function clearTheme(element: HTMLElement) {
  delete element.dataset.theme
}
