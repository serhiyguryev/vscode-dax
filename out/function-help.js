"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.formatSignatureText = formatSignatureText;
exports.createFunctionSnippet = createFunctionSnippet;
exports.createFunctionDocumentationMarkdown = createFunctionDocumentationMarkdown;
/**
 * Builds a DAX function signature such as "FILTER ( <Table>; <FilterExpression> )".
 */
function formatSignatureText(name, signature, separator) {
    const placeholders = signature.params.map((param) => `<${param}>`);
    if (signature.variadic) {
        placeholders.push('...');
    }
    return placeholders.length > 0 ? `${name} ( ${placeholders.join(`${separator} `)} )` : `${name} ()`;
}
/**
 * Creates a VS Code snippet body with a tab stop for every documented parameter.
 */
function createFunctionSnippet(name, signature, separator) {
    const placeholders = signature.params.map((param, index) => `\${${index + 1}:${param}}`);
    return `${name}(${placeholders.join(`${separator} `)})$0`;
}
/**
 * Creates Markdown-safe DAX Guide documentation for a function completion or hover tooltip.
 */
function createFunctionDocumentationMarkdown(name, signature, separator) {
    const signatureText = formatSignatureText(name, signature, separator);
    const guideLink = `[${name} on DAX Guide](https://dax.guide/${name.toLowerCase()}/)`;
    return ['```dax', signatureText, '```', '', signature.description ?? '', '', guideLink].filter(Boolean).join('\n');
}
//# sourceMappingURL=function-help.js.map