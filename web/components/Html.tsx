/** HTML that the build made from the Markdown in content/. The repo holds that content, and the reader checks it. */
export function Html({ html, className }: { html: string; className?: string }) {
  // biome-ignore lint/security/noDangerouslySetInnerHtml: the HTML comes from the Markdown in content/, not from a user
  return <div className={className} dangerouslySetInnerHTML={{ __html: html }} />;
}
