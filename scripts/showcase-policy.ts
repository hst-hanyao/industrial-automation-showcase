// Only the local hero loop may be included in the main site's asset manifest.
export function permittedLoop(file: string) {
  return /^(public|dist)\/media\/showcase\/wafer-loop\.(webm|mp4)$/.test(file)
}

export function withoutLoopReferences(file: string, content: string) {
  if (!/^dist\/assets\/[^/]+\.js$/.test(file)) return content
  return content.replace(/(["'`])media\/showcase\/wafer-loop\.(?:webm|mp4)\1/g, '')
}
