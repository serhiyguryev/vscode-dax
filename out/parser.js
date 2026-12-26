"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.tokenizeText = tokenizeText;
exports.splitIntoTopLevelBlocks = splitIntoTopLevelBlocks;
exports.formatDax = formatDax;
exports.getDaxDiagnostics = getDaxDiagnostics;
const multiCharOperators = ['<=', '>=', '<>', '!=', '||', '&&'];
const singleCharOperators = ['=', '<', '>', '+', '-', '*', '/', '%', '^', '&'];
const punctuationChars = ['(', ')', '[', ']', ',', ';', ':'];
function isTriviaToken(token) {
    return token.type === 'whitespace' || token.type === 'newline' || token.type === 'comment';
}
function isDigit(char) {
    return char >= '0' && char <= '9';
}
function isIdentifierStart(char) {
    return /[A-Za-z_\p{L}]/u.test(char);
}
function isIdentifierPart(char) {
    return /[A-Za-z0-9_\p{L}\p{N}]/u.test(char);
}
/**
 * Tokenizes a DAX document into a syntax-friendly token stream.
 */
function tokenizeText(text) {
    const tokens = [];
    let pos = 0;
    while (pos < text.length) {
        const char = text[pos];
        const next = text[pos + 1] ?? '';
        if (char === '\r') {
            tokens.push({ type: 'whitespace', value: char, start: pos, end: pos + 1 });
            pos += 1;
            continue;
        }
        if (char === '\n') {
            tokens.push({ type: 'newline', value: '\n', start: pos, end: pos + 1 });
            pos += 1;
            continue;
        }
        if (char === ' ' || char === '\t') {
            const start = pos;
            while (pos < text.length && (text[pos] === ' ' || text[pos] === '\t')) {
                pos += 1;
            }
            tokens.push({ type: 'whitespace', value: text.slice(start, pos), start, end: pos });
            continue;
        }
        if (char === '-' && next === '-') {
            const start = pos;
            pos += 2;
            while (pos < text.length && text[pos] !== '\n') {
                pos += 1;
            }
            tokens.push({ type: 'comment', value: text.slice(start, pos), start, end: pos });
            continue;
        }
        if (char === '/' && next === '/') {
            const start = pos;
            pos += 2;
            while (pos < text.length && text[pos] !== '\n') {
                pos += 1;
            }
            tokens.push({ type: 'comment', value: text.slice(start, pos), start, end: pos });
            continue;
        }
        if (char === '/' && next === '*') {
            const start = pos;
            pos += 2;
            while (pos < text.length && !(text[pos] === '*' && text[pos + 1] === '/')) {
                pos += 1;
            }
            if (pos < text.length) {
                pos += 2;
            }
            tokens.push({ type: 'comment', value: text.slice(start, pos), start, end: pos });
            continue;
        }
        if (char === '"') {
            const start = pos;
            pos += 1;
            let closed = false;
            while (pos < text.length) {
                if (text[pos] === '\\' && pos + 1 < text.length) {
                    pos += 2;
                    continue;
                }
                if (text[pos] === '"') {
                    pos += 1;
                    closed = true;
                    break;
                }
                pos += 1;
            }
            tokens.push({
                type: 'string',
                value: text.slice(start, pos),
                start,
                end: pos,
                unclosed: !closed
            });
            continue;
        }
        // Single-quoted identifiers/strings (DAX uses single quotes for table names and allows '' as escape)
        if (char === "'") {
            const start = pos;
            pos += 1;
            let closed = false;
            while (pos < text.length) {
                if (text[pos] === "'") {
                    if (text[pos + 1] === "'") {
                        // Escaped single quote, consume both
                        pos += 2;
                        continue;
                    }
                    pos += 1;
                    closed = true;
                    break;
                }
                pos += 1;
            }
            tokens.push({
                type: 'string',
                value: text.slice(start, pos),
                start,
                end: pos,
                unclosed: !closed
            });
            continue;
        }
        // Bracketed identifiers like [Column Name] including non-ASCII and spaces
        if (char === '[') {
            const start = pos;
            pos += 1;
            while (pos < text.length && text[pos] !== ']') {
                pos += 1;
            }
            if (pos < text.length && text[pos] === ']') {
                pos += 1;
            }
            tokens.push({ type: 'identifier', value: text.slice(start, pos), start, end: pos });
            continue;
        }
        if (isDigit(char)) {
            const start = pos;
            while (pos < text.length && isDigit(text[pos])) {
                pos += 1;
            }
            if (text[pos] === '.') {
                pos += 1;
                while (pos < text.length && isDigit(text[pos])) {
                    pos += 1;
                }
            }
            tokens.push({ type: 'number', value: text.slice(start, pos), start, end: pos });
            continue;
        }
        if (isIdentifierStart(char)) {
            const start = pos;
            pos += 1;
            while (pos < text.length && isIdentifierPart(text[pos])) {
                pos += 1;
            }
            tokens.push({ type: 'identifier', value: text.slice(start, pos), start, end: pos });
            continue;
        }
        const twoChar = char + next;
        if (multiCharOperators.includes(twoChar)) {
            tokens.push({ type: 'operator', value: twoChar, start: pos, end: pos + 2 });
            pos += 2;
            continue;
        }
        if (singleCharOperators.includes(char)) {
            tokens.push({ type: 'operator', value: char, start: pos, end: pos + 1 });
            pos += 1;
            continue;
        }
        if (punctuationChars.includes(char)) {
            tokens.push({ type: 'punctuation', value: char, start: pos, end: pos + 1 });
            pos += 1;
            continue;
        }
        tokens.push({ type: 'unknown', value: char, start: pos, end: pos + 1 });
        pos += 1;
    }
    return tokens;
}
function nextNonWhitespace(tokens, startIndex) {
    for (let index = startIndex + 1; index < tokens.length; index += 1) {
        const token = tokens[index];
        if (!isTriviaToken(token)) {
            return token;
        }
    }
    return undefined;
}
function nextNonWhitespaceIndex(tokens, startIndex) {
    for (let index = startIndex + 1; index < tokens.length; index += 1) {
        if (!isTriviaToken(tokens[index])) {
            return index;
        }
    }
    return undefined;
}
function findMatchingParen(tokens, openParenIndex) {
    let depth = 0;
    for (let index = openParenIndex + 1; index < tokens.length; index += 1) {
        const token = tokens[index];
        if (token.type === 'string' || token.type === 'comment') {
            continue;
        }
        if (token.value === '(') {
            depth += 1;
            continue;
        }
        if (token.value === ')') {
            if (depth === 0) {
                return index;
            }
            depth -= 1;
        }
    }
    return undefined;
}
function isFunctionSignatureParen(tokens, openParenIndex) {
    const closeIndex = findMatchingParen(tokens, openParenIndex);
    if (closeIndex === undefined) {
        return false;
    }
    const equalsIndex = nextNonWhitespaceIndex(tokens, closeIndex);
    if (equalsIndex === undefined) {
        return false;
    }
    const equalsToken = tokens[equalsIndex];
    if (equalsToken.type !== 'operator' || equalsToken.value !== '=') {
        return false;
    }
    const arrowIndex = nextNonWhitespaceIndex(tokens, equalsIndex);
    if (arrowIndex === undefined) {
        return false;
    }
    const arrowToken = tokens[arrowIndex];
    if (arrowToken.type !== 'operator') {
        return false;
    }
    if (arrowToken.value === '>') {
        return true;
    }
    if (arrowToken.value === '=' && nextNonWhitespace(tokens, arrowIndex)?.value === '>') {
        return true;
    }
    return false;
}
function hasNewlineBeforeNextSignificant(tokens, startIndex) {
    for (let index = startIndex + 1; index < tokens.length; index += 1) {
        const token = tokens[index];
        if (token.type === 'newline') {
            return true;
        }
        if (token.type !== 'whitespace' && token.type !== 'comment') {
            return false;
        }
    }
    return false;
}
function prevNonWhitespace(tokens, currentIndex) {
    for (let index = currentIndex - 1; index >= 0; index -= 1) {
        const token = tokens[index];
        if (!isTriviaToken(token)) {
            return token;
        }
    }
    return undefined;
}
function statementStartIndex(tokens, index) {
    let start = index;
    while (start > 0 && tokens[start - 1].type !== 'newline') {
        start -= 1;
    }
    while (start < tokens.length && isTriviaToken(tokens[start])) {
        if (tokens[start].type === 'newline') {
            break;
        }
        start += 1;
    }
    return start;
}
function statementEndIndex(tokens, index) {
    let current = index;
    let depth = 0;
    while (current < tokens.length) {
        const token = tokens[current];
        if (token.type === 'string' || token.type === 'comment') {
            current += 1;
            continue;
        }
        if (token.value === '(' || token.value === '[') {
            depth += 1;
            current += 1;
            continue;
        }
        if (token.value === ')' || token.value === ']') {
            depth = Math.max(depth - 1, 0);
            current += 1;
            continue;
        }
        if (token.type === 'newline') {
            if (depth > 0) {
                current += 1;
                continue;
            }
            let next = current + 1;
            let hadIndent = false;
            while (next < tokens.length && tokens[next].type === 'whitespace') {
                hadIndent = true;
                next += 1;
            }
            if (next >= tokens.length) {
                return tokens.length;
            }
            if (tokens[next].type === 'newline') {
                current = next;
                continue;
            }
            if (!hadIndent) {
                return next;
            }
        }
        current += 1;
    }
    return tokens.length;
}
function findMeasureDeclarationEquals(tokens, currentIndex) {
    const start = statementStartIndex(tokens, currentIndex);
    const end = statementEndIndex(tokens, start);
    let depth = 0;
    for (let index = start; index < end; index += 1) {
        const token = tokens[index];
        if (token.type === 'string') {
            continue;
        }
        if (token.value === '(') {
            depth += 1;
            continue;
        }
        if (token.value === ')') {
            depth = Math.max(depth - 1, 0);
            continue;
        }
        if (token.type === 'operator' && token.value === '=' && depth === 0) {
            return index;
        }
    }
    return undefined;
}
function isVarAssignmentBodyStart(tokens, index) {
    let newlineCount = 0;
    let previous;
    let previousIndex = -1;
    for (let i = index - 1; i >= 0; i -= 1) {
        const token = tokens[i];
        if (token.type === 'whitespace' || token.type === 'comment') {
            continue;
        }
        if (token.type === 'newline') {
            newlineCount += 1;
            continue;
        }
        previous = token;
        previousIndex = i;
        break;
    }
    if (!previous || previous.value !== '=' || newlineCount !== 1) {
        return false;
    }
    const start = statementStartIndex(tokens, previousIndex);
    for (let i = start; i < previousIndex; i += 1) {
        const token = tokens[i];
        if (token.type === 'whitespace' || token.type === 'newline' || token.type === 'comment') {
            continue;
        }
        return token.type === 'identifier' && token.value.toUpperCase() === 'VAR';
    }
    return false;
}
function hasTopLevelEqualsBefore(tokens, currentIndex) {
    const start = statementStartIndex(tokens, currentIndex);
    let depth = 0;
    for (let index = start; index < currentIndex; index += 1) {
        const token = tokens[index];
        if (token.type === 'string') {
            continue;
        }
        if (token.value === '(') {
            depth += 1;
            continue;
        }
        if (token.value === ')') {
            depth = Math.max(depth - 1, 0);
            continue;
        }
        if (token.type === 'operator' && token.value === '=' && depth === 0) {
            return true;
        }
    }
    return false;
}
function isMeasureDeclarationParen(tokens, parenIndex) {
    const previous = prevNonWhitespace(tokens, parenIndex);
    if (!previous || previous.type !== 'identifier') {
        return false;
    }
    if (hasTopLevelEqualsBefore(tokens, parenIndex)) {
        return false;
    }
    const equalsIndex = findMeasureDeclarationEquals(tokens, parenIndex);
    return equalsIndex !== undefined;
}
function isFunctionArgumentSeparator(tokens, index, parenStack) {
    if (parenStack.length === 0) {
        return false;
    }
    return [...parenStack].reverse().some((item) => item.functionCall);
}
function isCompactSingleLineFunctionCall(tokens, openParenIndex, functionCallStyle) {
    let depth = 0;
    let hadNewline = false;
    let hadTopLevelSeparator = false;
    let hadTopLevelComplexArg = false;
    for (let index = openParenIndex + 1; index < tokens.length; index += 1) {
        const token = tokens[index];
        if (token.type === 'newline') {
            hadNewline = true;
            continue;
        }
        if (token.value === '(') {
            // nested parentheses indicate a nested function call or complex argument
            hadTopLevelComplexArg = true;
            depth += 1;
            continue;
        }
        if (token.value === ')') {
            if (depth === 0) {
                if (functionCallStyle === 'expand') {
                    if (hadTopLevelSeparator || hadTopLevelComplexArg) {
                        return false;
                    }
                    return true;
                }
                if (hadTopLevelComplexArg) {
                    return false;
                }
                if (hadTopLevelSeparator) {
                    return !hadNewline;
                }
                return true;
            }
            depth = Math.max(depth - 1, 0);
            continue;
        }
        if (depth === 0 && (token.value === ',' || token.value === ';')) {
            hadTopLevelSeparator = true;
            continue;
        }
        // At top-level (depth === 0), encountering operators (other than separators)
        // means the argument is an expression (complex) and should not be compacted.
        if (depth === 0 && token.type === 'operator') {
            if (token.value !== ',' && token.value !== ';') {
                hadTopLevelComplexArg = true;
            }
        }
    }
    return false;
}
const declarationHeaderKeywords = new Set([
    'VAR',
    'RETURN',
    'EVALUATE',
    'DEFINE',
    'MEASURE',
    'TABLE',
    'COLUMN',
    'ORDER',
    'ORDERBY',
    'WITH',
    'AXIS',
    'GROUP',
    'TOTAL',
    'DENSIFY',
    'INCLUDE',
    'EXCLUDE'
]);
function isPotentialMeasureNameStart(token) {
    if (token.type === 'identifier') {
        const value = token.value.toUpperCase();
        if (declarationHeaderKeywords.has(value)) {
            return false;
        }
        return true;
    }
    return token.type === 'string';
}
function findMeasureDeclarationHeaderEnd(tokens, startIndex) {
    const first = tokens[startIndex];
    if (!first || !isPotentialMeasureNameStart(first)) {
        return undefined;
    }
    const end = statementEndIndex(tokens, startIndex);
    let depth = 0;
    for (let index = startIndex + 1; index < end; index += 1) {
        const token = tokens[index];
        if (token.type === 'whitespace' || token.type === 'newline' || token.type === 'comment') {
            continue;
        }
        if (token.type === 'string' || token.type === 'identifier' || token.type === 'number') {
            continue;
        }
        if (token.value === '(') {
            depth += 1;
            continue;
        }
        if (token.value === ')') {
            depth = Math.max(depth - 1, 0);
            continue;
        }
        if (token.type === 'operator') {
            if (token.value === '=' && depth === 0) {
                return index;
            }
            return undefined;
        }
        return undefined;
    }
    return undefined;
}
function isLineStart(tokens, index) {
    if (index === 0) {
        return true;
    }
    for (let i = index - 1; i >= 0; i -= 1) {
        const token = tokens[i];
        if (token.type === 'whitespace' || token.type === 'comment') {
            continue;
        }
        return token.type === 'newline';
    }
    return true;
}
function getParenthesisDepthBefore(tokens, index) {
    let depth = 0;
    for (let currentIndex = 0; currentIndex < index; currentIndex += 1) {
        const token = tokens[currentIndex];
        if (token.type === 'string' || token.type === 'comment') {
            continue;
        }
        if (token.value === '(') {
            depth += 1;
            continue;
        }
        if (token.value === ')') {
            depth = Math.max(depth - 1, 0);
            continue;
        }
    }
    return depth;
}
function findTopLevelMeasureDeclarationStarts(tokens) {
    const starts = [];
    const seen = new Set();
    for (let index = 0; index < tokens.length; index += 1) {
        const token = tokens[index];
        if (token.type !== 'operator' || token.value !== '=') {
            continue;
        }
        if (getParenthesisDepthBefore(tokens, index) !== 0) {
            continue;
        }
        const start = statementStartIndex(tokens, index);
        const first = tokens[start];
        if (!first || !isLineStart(tokens, start) || !isPotentialMeasureNameStart(first)) {
            continue;
        }
        if (first.type === 'identifier') {
            const upper = first.value.toUpperCase();
            if (upper === 'VAR' || upper === 'RETURN') {
                continue;
            }
        }
        if (!seen.has(start)) {
            seen.add(start);
            starts.push(start);
        }
    }
    starts.sort((a, b) => a - b);
    return starts;
}
/**
 * Splits a token stream into top-level blocks so formatting can preserve declarations.
 */
function splitIntoTopLevelBlocks(tokens) {
    const declarationStarts = findTopLevelMeasureDeclarationStarts(tokens);
    if (declarationStarts.length === 0) {
        return [tokens];
    }
    const blocks = [];
    let currentStart = 0;
    for (let i = 0; i < declarationStarts.length; i += 1) {
        let start = declarationStarts[i];
        while (start > currentStart) {
            const previous = tokens[start - 1];
            if (previous.type === 'whitespace' || previous.type === 'newline' || previous.type === 'comment') {
                start -= 1;
                continue;
            }
            break;
        }
        if (start > currentStart) {
            blocks.push(tokens.slice(currentStart, start));
        }
        const end = i + 1 < declarationStarts.length ? declarationStarts[i + 1] : tokens.length;
        blocks.push(tokens.slice(start, end));
        currentStart = end;
    }
    if (currentStart < tokens.length) {
        blocks.push(tokens.slice(currentStart));
    }
    return blocks;
}
function formatBlockTokens(tokens, text, options) {
    const result = [];
    let indent = 0;
    let atLineStart = true;
    let previousToken;
    const parenStack = [];
    let measureHeaderEnd;
    let measureHeaderActive = false;
    let ignoreNextNewline = false;
    let varStatementIndent = 0;
    let sawVarDeclaration = false;
    let signatureArrowMode = false;
    let skipNextArrowToken = false;
    for (let index = 0; index < tokens.length; index += 1) {
        const token = tokens[index];
        if (ignoreNextNewline && token.type !== 'newline' && token.type !== 'whitespace' && token.type !== 'comment') {
            ignoreNextNewline = false;
        }
        if (skipNextArrowToken) {
            if (token.type === 'operator' && token.value === '>') {
                skipNextArrowToken = false;
                continue;
            }
            if (!isTriviaToken(token)) {
                skipNextArrowToken = false;
            }
        }
        if (token.type === 'newline') {
            if (parenStack.some((item) => item.compactSingleLine)) {
                previousToken = token;
                continue;
            }
            if (measureHeaderActive && measureHeaderEnd !== undefined && index < measureHeaderEnd) {
                continue;
            }
            if (ignoreNextNewline) {
                ignoreNextNewline = false;
                previousToken = token;
                continue;
            }
            if (measureHeaderActive && measureHeaderEnd === undefined) {
                result.push(token.value);
                atLineStart = true;
                previousToken = token;
                continue;
            }
            result.push(token.value);
            atLineStart = true;
            previousToken = token;
            continue;
        }
        if (token.type === 'whitespace') {
            continue;
        }
        if (atLineStart && indent === 0 && !measureHeaderActive) {
            const headerEnd = findMeasureDeclarationHeaderEnd(tokens, index);
            if (headerEnd !== undefined) {
                measureHeaderActive = true;
                measureHeaderEnd = headerEnd;
                varStatementIndent = 0;
            }
            else if (token.type === 'identifier' && token.value.toUpperCase() === 'VAR') {
                varStatementIndent = 0;
            }
            else if (token.type === 'identifier' && token.value.toUpperCase() === 'RETURN') {
                varStatementIndent = 0;
            }
            if (isVarAssignmentBodyStart(tokens, index)) {
                varStatementIndent = 1;
            }
        }
        if (token.type === 'identifier' && token.value.toUpperCase() === 'VAR') {
            if (!atLineStart) {
                result.push('\n');
                atLineStart = true;
                previousToken = { type: 'newline', value: '\n', start: token.start, end: token.start };
            }
            if (result.length > 0 && !result[result.length - 1].endsWith('\n')) {
                result.push('\n');
                atLineStart = true;
            }
            if (sawVarDeclaration && atLineStart) {
                result.push('\n');
                atLineStart = true;
            }
            if (previousToken && previousToken.type !== 'newline' && previousToken.value !== '=') {
                result.push('\n');
                atLineStart = true;
            }
            sawVarDeclaration = true;
            varStatementIndent = 0;
        }
        if (token.type === 'identifier' && token.value.toUpperCase() === 'RETURN') {
            if (!atLineStart) {
                result.push('\n');
                atLineStart = true;
                previousToken = { type: 'newline', value: '\n', start: token.start, end: token.start };
            }
            varStatementIndent = 0;
        }
        if (atLineStart && token.value !== ')' && token.value !== ']') {
            result.push('    '.repeat(indent + varStatementIndent));
            atLineStart = false;
        }
        if (token.type === 'comment') {
            measureHeaderActive = false;
            measureHeaderEnd = undefined;
            varStatementIndent = 0;
            if (previousToken && previousToken.type !== 'newline' && !atLineStart) {
                result.push(' ');
            }
            result.push(token.value);
            previousToken = token;
            continue;
        }
        if (token.value === ',' || token.value === ';') {
            if (isFunctionArgumentSeparator(tokens, index, parenStack)) {
                while (result.length > 0 && /\s$/.test(result[result.length - 1])) {
                    const last = result[result.length - 1];
                    result[result.length - 1] = last.replace(/\s+$/, '');
                    if (result[result.length - 1].length === 0) {
                        result.pop();
                    }
                }
                result.push(token.value);
                const shouldBreak = options.functionCallStyle === 'expand' || hasNewlineBeforeNextSignificant(tokens, index);
                if (shouldBreak) {
                    result.push('\n');
                    atLineStart = true;
                    ignoreNextNewline = true;
                }
                else {
                    result.push(' ');
                }
                previousToken = token;
                continue;
            }
        }
        if (token.value === '(') {
            const potentialFunctionCall = previousToken?.type === 'identifier';
            const isFunctionCall = potentialFunctionCall && !isMeasureDeclarationParen(tokens, index);
            const isSignatureParen = !isFunctionCall && isFunctionSignatureParen(tokens, index);
            const compactSingleLine = isFunctionCall && isCompactSingleLineFunctionCall(tokens, index, options.functionCallStyle ?? 'auto');
            if (!isFunctionCall && isMeasureDeclarationParen(tokens, index) && previousToken && token.start > previousToken.end) {
                const originalGap = text.slice(previousToken.end, token.start);
                if (/\s/.test(originalGap)) {
                    result.push(' ');
                }
            }
            result.push(token.value);
            if (isSignatureParen && nextNonWhitespace(tokens, index)?.value !== ')') {
                result.push(' ');
            }
            parenStack.push({ functionCall: isFunctionCall, compactSingleLine, lineIndent: indent + varStatementIndent, specialType: isSignatureParen ? 'functionSignature' : undefined });
            if (isFunctionCall && !nextNonWhitespace(tokens, index)?.value?.match(/^\)$/)) {
                if (!compactSingleLine) {
                    indent += 1;
                    if (!hasNewlineBeforeNextSignificant(tokens, index)) {
                        result.push('\n');
                        atLineStart = true;
                        ignoreNextNewline = true;
                    }
                }
            }
            previousToken = token;
            continue;
        }
        if (token.value === ')') {
            const stackItem = parenStack.pop();
            if (stackItem?.functionCall) {
                const previousSignificant = prevNonWhitespace(tokens, index);
                if (stackItem.compactSingleLine) {
                    while (result.length > 0 && /\s$/.test(result[result.length - 1])) {
                        const last = result[result.length - 1];
                        result[result.length - 1] = last.replace(/\s+$/g, '');
                        if (result[result.length - 1].length === 0) {
                            result.pop();
                        }
                    }
                }
                else if (previousSignificant?.value === '(') {
                    while (result.length > 0 && /\s$/.test(result[result.length - 1])) {
                        const last = result[result.length - 1];
                        result[result.length - 1] = last.replace(/\s+$/g, '');
                        if (result[result.length - 1].length === 0) {
                            result.pop();
                        }
                    }
                    indent = Math.max(indent - 1, 0);
                }
                else {
                    if (!atLineStart) {
                        result.push('\n');
                        atLineStart = true;
                    }
                    indent = Math.max(indent - 1, 0);
                    result.push('    '.repeat(stackItem.lineIndent));
                    atLineStart = false;
                }
            }
            if (stackItem?.specialType === 'functionSignature') {
                const previousSignificant = prevNonWhitespace(tokens, index);
                if (previousSignificant && previousSignificant.value !== '(') {
                    if (!result[result.length - 1]?.endsWith(' ')) {
                        result.push(' ');
                    }
                }
                signatureArrowMode = true;
            }
            result.push(token.value);
            previousToken = token;
            continue;
        }
        if (token.value === '[' || token.value === ']') {
            result.push(token.value);
            previousToken = token;
            continue;
        }
        if (token.type === 'operator') {
            if (signatureArrowMode && token.value === '=' && nextNonWhitespace(tokens, index)?.value === '>') {
                while (result.length > 0 && /\s$/.test(result[result.length - 1])) {
                    const last = result[result.length - 1];
                    result[result.length - 1] = last.replace(/\s+$/, '');
                    if (result[result.length - 1].length === 0) {
                        result.pop();
                    }
                }
                if (!result[result.length - 1]?.endsWith(' ')) {
                    result.push(' ');
                }
                result.push('=>');
                skipNextArrowToken = true;
                signatureArrowMode = false;
                previousToken = { type: 'operator', value: '=>', start: token.start, end: token.end };
                continue;
            }
            if (token.value === '=' && measureHeaderActive && measureHeaderEnd === index) {
                measureHeaderActive = false;
                measureHeaderEnd = undefined;
            }
            if (!atLineStart && token.value === '=' && !result[result.length - 1]?.endsWith(' ')) {
                result.push(' ');
            }
            if (!atLineStart && !result[result.length - 1]?.endsWith(' ')) {
                result.push(' ');
            }
            result.push(token.value);
            result.push(' ');
            previousToken = token;
            continue;
        }
        if (shouldSpaceBefore(token, previousToken)) {
            result.push(' ');
        }
        result.push(token.value);
        previousToken = token;
    }
    return result
        .join('')
        .replace(/[ \t]+\n/g, '\n')
        .replace(/\n{3,}/g, '\n\n');
}
function shouldSpaceBefore(token, previous) {
    if (!previous) {
        return false;
    }
    if (previous.type === 'operator' || previous.type === 'newline') {
        return false;
    }
    if (previous.value === '(' || previous.value === '[' || previous.value === ',' || previous.value === ';') {
        return false;
    }
    if (token.type === 'operator') {
        return false;
    }
    if (token.value === ')' || token.value === ']' || token.value === ',' || token.value === ';') {
        return false;
    }
    if (token.type === 'identifier' && token.value.startsWith('[')) {
        return false;
    }
    return true;
}
/**
 * Formats a DAX document using the provided formatting options.
 */
function formatDax(text, options = {}) {
    const tokens = tokenizeText(text);
    const blocks = splitIntoTopLevelBlocks(tokens);
    return blocks.map((block) => formatBlockTokens(block, text, options)).join('');
}
/**
 * Produces diagnostics for structural issues such as mismatched delimiters or unclosed strings.
 */
function getDaxDiagnostics(text, regionalSeparator) {
    const tokens = tokenizeText(text);
    const diagnostics = [];
    const stack = [];
    for (let index = 0; index < tokens.length; index += 1) {
        const token = tokens[index];
        if (token.type === 'string' && token.unclosed) {
            diagnostics.push({
                start: token.start,
                end: token.end,
                message: 'Unclosed string literal.'
            });
        }
        if (token.value === '(') {
            const previous = prevNonWhitespace(tokens, index);
            const isFunctionCall = previous?.type === 'identifier';
            stack.push({ type: 'paren', token, functionCall: isFunctionCall });
            continue;
        }
        if (token.value === ')') {
            const top = stack[stack.length - 1];
            if (!top || top.type !== 'paren') {
                diagnostics.push({
                    start: token.start,
                    end: token.end,
                    message: 'Unmatched closing parenthesis.'
                });
            }
            else {
                stack.pop();
            }
            continue;
        }
        if (token.value === '[') {
            stack.push({ type: 'bracket', token });
            continue;
        }
        if (token.value === ']') {
            const top = stack[stack.length - 1];
            if (!top || top.type !== 'bracket') {
                diagnostics.push({
                    start: token.start,
                    end: token.end,
                    message: 'Unmatched closing bracket.'
                });
            }
            else {
                stack.pop();
            }
            continue;
        }
        if (token.value === ',' || token.value === ';') {
            const functionCall = [...stack]
                .reverse()
                .find((item) => item.type === 'paren' && item.functionCall);
            if (functionCall) {
                const invalid = regionalSeparator === 'comma' ? token.value === ';' : token.value === ',';
                if (invalid) {
                    const expected = regionalSeparator === 'comma' ? 'comma' : 'semicolon';
                    diagnostics.push({
                        start: token.start,
                        end: token.end,
                        message: `Invalid function argument separator. Expected ${expected} style.`
                    });
                }
            }
        }
    }
    for (const item of stack) {
        diagnostics.push({
            start: item.token.start,
            end: item.token.end,
            message: item.type === 'paren'
                ? 'Unmatched opening parenthesis.'
                : 'Unmatched opening bracket.'
        });
    }
    return diagnostics;
}
//# sourceMappingURL=parser.js.map