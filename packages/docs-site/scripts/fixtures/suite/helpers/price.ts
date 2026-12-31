export function withTax(ctx: { env: NodeJS.ProcessEnv }, price: number): number {
  return Math.round(price * 1.19 * 100) / 100;
}
