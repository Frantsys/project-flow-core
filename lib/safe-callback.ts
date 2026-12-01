/** Só aceita caminhos internos, para não redirecionar para outro site depois do login. */
export function safeCallback(value: string | null) {
  return value && value.startsWith("/") && !value.startsWith("//") ? value : "/workspaces";
}
