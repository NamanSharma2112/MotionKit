const escape = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

/* Small TSX tokenizer: comments, strings, keywords, JSX tags, calls, numbers.
   Runs on the server, so the browser only receives finished markup. */
const TOKEN = new RegExp(
  [
    /(\/\*[\s\S]*?\*\/|\/\/[^\n]*)/, // 1 comment
    /("(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*'|`(?:[^`\\]|\\.)*`)/, // 2 string
    /\b(import|from|export|default|function|return|const|let|if|else|for|of|in|while|new|type|async|await|try|catch|typeof|as|null|undefined|true|false|void|break|continue|extends)\b/, // 3 keyword
    /(<\/?[A-Za-z][\w.]*)/, // 4 tag
    /\b([A-Za-z_$][\w$]*)(?=\()/, // 5 call
    /\b(\d[\d._]*)\b/, // 6 number
  ]
    .map((r) => r.source)
    .join("|"),
  "g",
);
const KINDS = ["com", "str", "kw", "name", "fn", "num"];

export function highlight(code: string) {
  let out = "";
  let last = 0;
  for (const m of code.matchAll(TOKEN)) {
    const kind = KINDS[m.slice(1).findIndex((g) => g !== undefined)];
    out += escape(code.slice(last, m.index)) + `<span class="mk-tok-${kind}">${escape(m[0])}</span>`;
    last = m.index + m[0].length;
  }
  return out + escape(code.slice(last));
}
