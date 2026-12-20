export type SourceTokenKind = 'plain' | 'comment' | 'string' | 'keyword' | 'number' | 'tag' | 'attribute'
export type SourceLanguage = 'csharp' | 'xml' | 'st'

export interface SourceToken {
  readonly text: string
  readonly kind: SourceTokenKind
}

const csharpKeywords = new Set('abstract as async await base bool break byte case catch char class const continue decimal default delegate do double else enum event explicit extern false finally fixed float for foreach if implicit in int interface internal is lock long namespace new null object operator out override params partial private protected public readonly record ref return sealed short sizeof stackalloc static string struct switch this throw true try typeof uint ulong unchecked unsafe ushort using var virtual void volatile while yield Task ValueTask'.split(' '))
const stKeywords = new Set((
  'PROGRAM FUNCTION FUNCTION_BLOCK END_PROGRAM END_FUNCTION END_FUNCTION_BLOCK ' +
  'VAR VAR_INPUT VAR_OUTPUT VAR_IN_OUT VAR_GLOBAL VAR_TEMP VAR_STAT CONSTANT RETAIN PERSISTENT END_VAR ' +
  'TYPE STRUCT END_STRUCT END_TYPE ARRAY OF POINTER REFERENCE TO AT ' +
  'IF THEN ELSIF ELSE END_IF CASE END_CASE FOR DO BY END_FOR WHILE END_WHILE REPEAT UNTIL END_REPEAT EXIT RETURN CONTINUE ' +
  'AND OR XOR NOT MOD TRUE FALSE ' +
  'BOOL BYTE WORD DWORD LWORD SINT USINT INT UINT DINT UDINT LINT ULINT REAL LREAL TIME LTIME DATE DT TOD STRING WSTRING ' +
  'PVOID T_AMSNID T_AMSNETID T_IPV4ADDR T_HSOCKET AXIS_REF MC_DIRECTION'
).split(/\s+/))

const csharpPattern = /\/\/[^\n]*|\/\*[\s\S]*?\*\/|@"(?:""|[^"])*"|\$?"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|\b[A-Za-z_]\w*\b|\b\d+(?:\.\d+)?\b/g
const xmlPattern = /<!--[\s\S]*?-->|"[^"]*"|'[^']*'|<\/?[\w:.-]+|<\?[\w:.-]+|\b[\w:.-]+(?=\s*=)|\?>|\/?>/g
const stPattern = /\/\/[^\n]*|\(\*[\s\S]*?\*\)|\{attribute\b[^}]*\}|'(?:\\.|[^'\\])*'|"(?:\\.|[^"\\])*"|\b(?:L?TIME|T)#[\w.]+|\b(?:[A-Za-z_]\w*#)?(?:16#[0-9A-Fa-f_]+|2#[01_]+|8#[0-7_]+)|%[IQM][XBWDL]?\*|\b[A-Za-z_]\w*\b|\b\d+(?:\.\d+)?(?:[eE][+-]?\d+)?\b/g

export function highlightSource(text: string, language: SourceLanguage): readonly SourceToken[] {
  const sourcePattern = language === 'xml' ? xmlPattern.source : language === 'st' ? stPattern.source : csharpPattern.source
  const pattern = new RegExp(sourcePattern, 'g')
  const tokens: SourceToken[] = []
  let cursor = 0
  for (const match of text.matchAll(pattern)) {
    const position = match.index
    if (position > cursor) tokens.push({ text: text.slice(cursor, position), kind: 'plain' })
    const value = match[0]
    let kind: SourceTokenKind = 'plain'
    if (value.startsWith('//') || value.startsWith('/*') || value.startsWith('<!--') || value.startsWith('(*')) {
      kind = 'comment'
    } else if (language === 'st' && value.startsWith('{attribute')) {
      kind = 'attribute'
    } else if (/^[@$]?["']/.test(value)) {
      kind = 'string'
    } else if (language === 'xml') {
      kind = value.startsWith('<') || value.endsWith('>') ? 'tag' : 'attribute'
    } else if (language === 'st') {
      if (value.startsWith('%') || /^(?:L?TIME|T)#/i.test(value) || /^(?:[A-Za-z_]\w*#)?(?:16#|2#|8#)/i.test(value) || /^\d/.test(value)) {
        kind = 'number'
      } else if (stKeywords.has(value.toUpperCase())) {
        kind = 'keyword'
      }
    } else if (csharpKeywords.has(value)) {
      kind = 'keyword'
    } else if (/^\d/.test(value)) {
      kind = 'number'
    }
    tokens.push({ text: value, kind })
    cursor = position + value.length
  }
  if (cursor < text.length) tokens.push({ text: text.slice(cursor), kind: 'plain' })
  return tokens
}

export function highlightSourceLines(lines: readonly string[], language: SourceLanguage): readonly (readonly SourceToken[])[] {
  const output: SourceToken[][] = [[]]
  for (const token of highlightSource(lines.join('\n'), language)) {
    token.text.split('\n').forEach((part, index) => {
      if (index > 0) output.push([])
      if (part) output[output.length - 1]?.push({ text: part, kind: token.kind })
    })
  }
  return output
}
