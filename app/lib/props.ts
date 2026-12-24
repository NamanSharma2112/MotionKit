import "server-only";
import ts from "typescript";

export type PropRow = { name: string; type: string; defaultValue: string | null; required: boolean; description: string };

/* Reads the props of a file's default export straight from its types, defaults
   and JSDoc, so the docs table can't drift from the code. Build time only. */
export function extractProps(source: string): PropRow[] {
  const file = ts.createSourceFile("c.tsx", source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  const aliases = new Map<string, ts.TypeNode | ts.InterfaceDeclaration>();
  const functions = new Map<string, ts.FunctionLikeDeclaration>();
  let main: ts.FunctionLikeDeclaration | undefined;
  let mainName = "";

  file.forEachChild((node) => {
    if (ts.isTypeAliasDeclaration(node)) aliases.set(node.name.text, node.type);
    if (ts.isInterfaceDeclaration(node)) aliases.set(node.name.text, node);
    if (ts.isFunctionDeclaration(node)) {
      if (node.name) functions.set(node.name.text, node);
      if (node.modifiers?.some((m) => m.kind === ts.SyntaxKind.DefaultKeyword)) main = node;
    }
    if (ts.isVariableStatement(node)) {
      for (const d of node.declarationList.declarations) {
        if (ts.isIdentifier(d.name) && d.initializer && ts.isArrowFunction(d.initializer)) {
          functions.set(d.name.text, d.initializer);
        }
      }
    }
    if (ts.isExportAssignment(node) && ts.isIdentifier(node.expression)) mainName = node.expression.text;
  });
  main ??= functions.get(mainName);
  const param = main?.parameters[0];
  if (!param) return [];

  const defaults = new Map<string, string>();
  if (ts.isObjectBindingPattern(param.name)) {
    for (const el of param.name.elements) {
      const key = (el.propertyName ?? el.name).getText(file);
      if (el.initializer) defaults.set(key, el.initializer.getText(file).replace(/\s+/g, " "));
    }
  }

  let type: ts.Node | undefined = param.type;
  if (type && ts.isTypeReferenceNode(type)) type = aliases.get(type.typeName.getText(file));
  const members =
    type && (ts.isTypeLiteralNode(type) || ts.isInterfaceDeclaration(type)) ? type.members : [];

  return [...members].filter(ts.isPropertySignature).flatMap((m) => {
    const name = m.name.getText(file);
    if (name === "trigger") return []; // internal replay hook
    const doc = ts
      .getJSDocCommentsAndTags(m)
      .map((d) => (typeof d.comment === "string" ? d.comment : ""))
      .join(" ")
      .replace(/\s+/g, " ")
      .trim();
    return [
      {
        name,
        type: m.type?.getText(file).replace(/\s+/g, " ") ?? "unknown",
        defaultValue: defaults.get(name) ?? null,
        required: !m.questionToken,
        description: doc,
      },
    ];
  });
}
