// A single hand-off within this tab. Never put message contents in a URL or store them on disk.
let pending: { projectId: string; token: string; text: string } | undefined;
let sequence = 0;

export function prepareDraft(projectId: string, text: string) {
  const token = `${Date.now().toString(36)}-${++sequence}`;
  pending = { projectId, token, text };
  return token;
}

export function projectDraft(projectId: string | null, token: string | null) {
  return pending && pending.projectId === projectId && pending.token === token ? pending.text : "";
}

export function discardDraft(token: string | null) {
  if (pending?.token === token) pending = undefined;
}
