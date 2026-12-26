# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [1.1.2] - 2026-12-27

### Added
- **Code Formatting**: Configurable formatting for DAX source files with customizable function-call layout.
- **Hover Documentation**: Interactive tooltips featuring function signatures, help descriptions, and DAX Guide links.
- **Real-Time Diagnostics**: On-the-fly syntax diagnostics for unmatched parentheses/brackets, unclosed strings, and invalid regional separators.
- **Markdown Integration**: DAX syntax highlighting within Markdown code blocks.

### Fixed
- **Extension Stability**: Resolved intermittent extension crashes during rapid typing and large file parsing.
- **Parser Edge Cases**: Fixed false-positive diagnostic errors triggered by complex nested brackets and regional parameter separators.

### Changed
- **Code Refactoring**: Overhauled internal AST parser and tokenization pipeline to improve execution speed and decrease overall memory overhead.

## [1.0.0] - 2026-08-08

### Added
- **IntelliSense & Autocomplete**: Autocomplete support for DAX functions, statement keywords, and data types.
- **Function Snippets**: Built-in function snippets with named parameter placeholders and support for regional parameter separators.

### Changed
- Promoted extension status from Preview to official 1.0.0 General Availability.

## [0.0.8] - 2026-06-07

### Added
- **Expanded Highlighting**: Support for functions, operators, numbers, identifiers, strings, and multi-line block comments (`/* ... */`).
- **File Association**: Native file association for `.dax` extension files in VS Code.

## [0.0.4] - 2026-05-10

### Added
- **Initial Preview**: Basic language registration for DAX files in VS Code.
- **Basic Highlighting**: Initial support for core DAX keywords and single-line comments (`--`, `//`).
