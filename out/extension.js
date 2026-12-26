"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.activate = activate;
exports.deactivate = deactivate;
const vscode = __importStar(require("vscode"));
const fs = __importStar(require("fs"));
const path = __importStar(require("path"));
const parser_1 = require("./parser");
const function_help_1 = require("./function-help");
/**
 * Reads a JSON array of strings from the data/ folder, tolerating missing/invalid files.
 */
function loadJsonStringList(extensionPath, fileName) {
    try {
        const filePath = path.join(extensionPath, 'data', fileName);
        const parsed = JSON.parse(fs.readFileSync(filePath, 'utf8'));
        return Array.isArray(parsed) ? parsed.filter((item) => typeof item === 'string') : [];
    }
    catch (error) {
        console.error(`DAX: failed to load ${fileName}`, error);
        return [];
    }
}
/**
 * Reads the curated function signature/description map from data/dax-function-signatures.json.
 */
function loadFunctionSignatures(extensionPath) {
    try {
        const filePath = path.join(extensionPath, 'data', 'dax-function-signatures.json');
        return JSON.parse(fs.readFileSync(filePath, 'utf8'));
    }
    catch (error) {
        console.error('DAX: failed to load dax-function-signatures.json', error);
        return {};
    }
}
/**
 * Creates DAX Guide documentation shared by function completions and hover tooltips.
 */
function createFunctionDocumentation(name, signature, separator) {
    return new vscode.MarkdownString((0, function_help_1.createFunctionDocumentationMarkdown)(name, signature, separator));
}
/**
 * Builds the static completion item list from the DAX Guide-derived data files
 * (see scripts/update-dax-lists.js) bundled under data/.
 */
function loadCompletionData(extensionPath) {
    return {
        functions: loadJsonStringList(extensionPath, 'dax-functions.json')
            // DAX function names only ever contain letters, digits and dots (e.g. BETA.DIST);
            // the source data also contains hyphenated/compact slug variants that aren't valid DAX.
            .filter((name) => !/-/.test(name)),
        keywords: loadJsonStringList(extensionPath, 'dax-keywords.json'),
        datatypes: loadJsonStringList(extensionPath, 'dax-datatypes.json'),
        signatures: loadFunctionSignatures(extensionPath)
    };
}
function buildCompletionItems(completionData, separator) {
    const { functions, keywords, datatypes, signatures } = completionData;
    const functionItems = functions.map((name) => {
        const signature = signatures[name];
        const item = new vscode.CompletionItem(name, vscode.CompletionItemKind.Function);
        const guideLink = `[${name} on DAX Guide](https://dax.guide/${name.toLowerCase()}/)`;
        if (signature) {
            const signatureText = (0, function_help_1.formatSignatureText)(name, signature, separator);
            item.insertText = new vscode.SnippetString((0, function_help_1.createFunctionSnippet)(name, signature, separator));
            item.detail = signatureText;
            item.documentation = createFunctionDocumentation(name, signature, separator);
        }
        else {
            item.insertText = new vscode.SnippetString(`${name}($0)`);
            item.detail = 'DAX function';
            item.documentation = new vscode.MarkdownString(guideLink);
        }
        return item;
    });
    const keywordItems = keywords.map((keyword) => {
        const display = keyword.replace(/-/g, ' ');
        const item = new vscode.CompletionItem(display, vscode.CompletionItemKind.Keyword);
        item.insertText = display;
        item.detail = 'DAX keyword';
        item.documentation = new vscode.MarkdownString(`[${display} on DAX Guide](https://dax.guide/st/${keyword.toLowerCase()}/)`);
        return item;
    });
    const datatypeItems = datatypes.map((datatype) => {
        const item = new vscode.CompletionItem(datatype, vscode.CompletionItemKind.TypeParameter);
        item.detail = 'DAX data type';
        item.documentation = new vscode.MarkdownString(`[${datatype} on DAX Guide](https://dax.guide/dt/${datatype.toLowerCase()}/)`);
        return item;
    });
    return [...functionItems, ...keywordItems, ...datatypeItems];
}
/**
 * Returns the full text range for the provided document.
 */
function getDocumentRange(document) {
    const lastLine = document.lineCount - 1;
    const lastLineLength = document.lineAt(lastLine).text.length;
    return new vscode.Range(new vscode.Position(0, 0), new vscode.Position(lastLine, lastLineLength));
}
/**
 * Reads a workspace setting for the active DAX document.
 */
function readSetting(document, key, fallback) {
    const config = vscode.workspace.getConfiguration('dax', document.uri);
    return config.get(key, fallback);
}
/**
 * Reads the configured regional argument separator for the active document.
 */
function readSeparatorSetting(document) {
    const value = readSetting(document, 'regionalArgumentSeparator', 'comma');
    return value === 'semicolon' ? 'semicolon' : 'comma';
}
/**
 * Reads the configured function call formatting style for the active document.
 */
function readFunctionCallStyleSetting(document) {
    const value = readSetting(document, 'formatting.functionCallStyle', 'auto');
    if (value === 'compact' || value === 'expand') {
        return value;
    }
    return 'auto';
}
/**
 * Builds the diagnostic collection for a single DAX document.
 */
function buildDiagnostics(document) {
    const text = document.getText();
    const regionalSeparator = readSeparatorSetting(document);
    const diagnostics = (0, parser_1.getDaxDiagnostics)(text, regionalSeparator);
    return diagnostics.map((item) => {
        const range = new vscode.Range(document.positionAt(item.start), document.positionAt(item.end));
        return new vscode.Diagnostic(range, item.message, vscode.DiagnosticSeverity.Error);
    });
}
/**
 * Activates the DAX extension by registering diagnostics and formatting support.
 */
function activate(context) {
    const diagnostics = vscode.languages.createDiagnosticCollection('dax');
    context.subscriptions.push(diagnostics);
    const updateDocumentDiagnostics = (document) => {
        if (document.languageId !== 'dax') {
            return;
        }
        const documentDiagnostics = buildDiagnostics(document);
        diagnostics.set(document.uri, documentDiagnostics);
    };
    context.subscriptions.push(vscode.workspace.onDidOpenTextDocument(updateDocumentDiagnostics), vscode.workspace.onDidChangeTextDocument((event) => updateDocumentDiagnostics(event.document)), vscode.workspace.onDidCloseTextDocument((document) => diagnostics.delete(document.uri)), vscode.workspace.onDidChangeConfiguration((event) => {
        if (event.affectsConfiguration('dax.regionalArgumentSeparator')) {
            vscode.workspace.textDocuments.forEach(updateDocumentDiagnostics);
        }
    }));
    vscode.workspace.textDocuments.forEach(updateDocumentDiagnostics);
    const completionData = loadCompletionData(context.extensionPath);
    const completionItems = {
        comma: buildCompletionItems(completionData, ','),
        semicolon: buildCompletionItems(completionData, ';')
    };
    context.subscriptions.push(vscode.languages.registerDocumentFormattingEditProvider('dax', {
        provideDocumentFormattingEdits(document) {
            const functionCallStyle = readFunctionCallStyleSetting(document);
            const formatted = (0, parser_1.formatDax)(document.getText(), { functionCallStyle });
            return [vscode.TextEdit.replace(getDocumentRange(document), formatted)];
        }
    }));
    context.subscriptions.push(vscode.languages.registerCompletionItemProvider('dax', {
        provideCompletionItems(document) {
            return completionItems[readSeparatorSetting(document)];
        }
    }));
    const functionSignatures = completionData.signatures;
    context.subscriptions.push(vscode.languages.registerHoverProvider('dax', {
        provideHover(document, position) {
            const range = document.getWordRangeAtPosition(position, /[A-Za-z][A-Za-z0-9.]*/);
            if (!range) {
                return undefined;
            }
            const name = document.getText(range).toUpperCase();
            const signature = functionSignatures[name];
            if (!signature) {
                return undefined;
            }
            const separator = readSeparatorSetting(document) === 'semicolon' ? ';' : ',';
            return new vscode.Hover(createFunctionDocumentation(name, signature, separator), range);
        }
    }));
}
/**
 * Cleans up any extension state when the extension is deactivated.
 */
function deactivate() {
    // Nothing to dispose explicitly; subscriptions clean up automatically.
}
//# sourceMappingURL=extension.js.map