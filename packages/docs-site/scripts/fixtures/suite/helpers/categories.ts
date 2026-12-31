export function findCategory(ctx: unknown, list: { id: number; name: string }[], name: string): number {
  const found = list.find((c) => c.name === name);
  if (!found) throw new Error(`there is no category "${name}"`);
  return found.id;
}
