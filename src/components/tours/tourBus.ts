type Handler = (name: string) => void;
const handlers = new Set<Handler>();
export function emitTourEvent(name: string): void {
  handlers.forEach((h) => h(name));
}
export function onTourEvent(handler: Handler): () => void {
  handlers.add(handler);
  return () => handlers.delete(handler);
}
