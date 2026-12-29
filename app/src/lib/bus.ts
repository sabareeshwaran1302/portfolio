type ProjectOpenDetail = { id: string };

const EVENT = "portfolio:open-project";

export function requestProject(id: string) {
  window.dispatchEvent(new CustomEvent<ProjectOpenDetail>(EVENT, { detail: { id } }));
}

export function onProjectRequest(handler: (id: string) => void) {
  const listener = (event: Event) => {
    const detail = (event as CustomEvent<ProjectOpenDetail>).detail;
    if (detail?.id) handler(detail.id);
  };
  window.addEventListener(EVENT, listener);
  return () => window.removeEventListener(EVENT, listener);
}
