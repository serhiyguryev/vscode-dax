# Data Analysis Expressions (DAX) Support

Provides syntax highlighting, diagnostics, formatting, autocomplete, function snippets, and hover documentation for Data Analysis Expressions (DAX) in Visual Studio Code.

## Features

- Syntax highlighting for DAX keywords, functions, operators, numbers, identifiers, strings, comments, parentheses, and brackets
- Comments are highlighted for line comments beginning with `--` or `//`, and block comments enclosed by `/*` and `*/`
- Support for `.dax` files and DAX code blocks inside Markdown
- Formatting for DAX source with configurable function-call layout
- Autocomplete for DAX functions, statement keywords, and data types
- Function snippets with named parameter placeholders and regional separators
- Hover tooltips with function signatures, help descriptions, and DAX Guide links
- Real-time diagnostics for unmatched parentheses and brackets, unclosed string literals, and invalid regional argument separators

## Installation

Install the extension from within Visual Studio Code:

1. Open the Extensions view with `Ctrl+Shift+X`.
2. Search for `DAX`.
3. Click **Install**.

To install from a packaged VSIX file:

1. Download the `.vsix` package from the GitHub repository's Releases page or the [Open VSX Registry](https://open-vsx.org).
2. Open the Command Palette and run **Extensions: Install from VSIX...**.
3. Select the package file.

## Usage

Once installed:

- Open or create a file with the `.dax` extension.
- Type a function name and choose a completion to insert its function call and parameter placeholders.
- Hover over a supported function name to view its signature, description, and DAX Guide link.
- Use **Format Document** to format DAX source.
- Review diagnostics as you type to catch common syntax issues quickly.

## Configuration

The extension provides the following settings:

- `dax.regionalArgumentSeparator`: controls whether function arguments use `comma` or `semicolon` separators. Valid values: `comma`, `semicolon`.
- `dax.formatting.functionCallStyle`: controls the formatting style for function calls. Valid values: `auto`, `compact`, `expand`.

### Example

```json
{
  "dax.regionalArgumentSeparator": "semicolon",
  "dax.formatting.functionCallStyle": "expand"
}
```

The regional separator applies to formatting, diagnostics, completion snippets, and hover signatures. It can also be overridden for DAX files with a language-specific setting:

```json
{
  "[dax]": {
    "dax.regionalArgumentSeparator": "semicolon"
  }
}
```

## Data and Telemetry

This extension is built with user privacy as a top priority:

- **No Data Collection**: The extension does **not** collect, store, or transmit any user data, usage statistics, source code, or personal information.
- **No Telemetry / Tracking**: No analytics, telemetry events, or tracking beacons are embedded within the extension.
- **Fully Offline Execution**: All parsing, formatting, diagnostic evaluation, and code snippet features run entirely locally on your machine.
- **External Links**: Hover documentation contains optional links to external references (such as [DAX Guide](https://dax.guide/)), which are only opened when explicitly clicked by the user.

## License

Licensed under the [GNU General Public License v3.0](https://github.com/serhiyguryev/vscode-dax/blob/main/LICENSE)
