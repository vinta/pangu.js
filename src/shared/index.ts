// CJK is short for Chinese, Japanese, and Korean
//
// ANS is short for Alphabets, Numbers, and Symbols:
// A is A-Za-z. Only the ANS_* extended sets below (feeding CJK_ANS and ANS_CJK) additionally cover Greek and Coptic, every other A/AN-named rule is bare ASCII
// N includes 0-9
// S varies per rule, see the symbol sets below
//
// For more about Unicode blocks, see https://symbl.cc/en/unicode-table/
//
// Every rule must take linear time on a long line. A run that can fail starts matching only at its first character, hence lookbehinds like (?<! )

// Unicode blocks. A name that ends in a carve-out marks a range that is deliberately smaller than its whole block, so widening it back to the block boundary is a wrong edit, not a tidy-up
export const CJK_RADICALS_SUPPLEMENT = '\u2e80-\u2eff';
export const KANGXI_RADICALS = '\u2f00-\u2fdf';
export const HIRAGANA = '\u3040-\u309f';
export const KATAKANA_NO_MIDDLE_DOT = '\u30a0-\u30fa\u30fc-\u30ff'; // The Katakana block ends at \u30ff, but \u30fb is the character that MIDDLE_DOT normalizes to, so it must not read as CJK itself
export const BOPOMOFO = '\u3100-\u312f';
export const ENCLOSED_CJK_LETTERS_AND_MONTHS = '\u3200-\u32ff';
export const CJK_UNIFIED_IDEOGRAPHS_EXTENSION_A = '\u3400-\u4dbf';
export const CJK_UNIFIED_IDEOGRAPHS = '\u4e00-\u9fff';
export const CJK_COMPATIBILITY_IDEOGRAPHS = '\uf900-\ufaff';
export const GREEK_AND_COPTIC = '\u0370-\u03ff';
export const LATIN_1_SUPPLEMENT_AFTER_NBSP = '\u00a1-\u00ff'; // The Latin-1 Supplement block starts at \u0080, but this range starts one past NBSP (\u00a0) so an NBSP lands in no character class at all. See ADR 0009
export const NUMBER_FORMS = '\u2150-\u218f';
export const LETTERLIKE_SYMBOLS = '\u2100-\u214f';
export const DINGBATS = '\u2700-\u27bf';

// Every currency sign pangu spaces. \u00a2-\u00a5 is also in LATIN_1_SUPPLEMENT_AFTER_NBSP, repeated here so this set stays complete. \u0e3f is the baht sign, which Unicode keeps in the Thai block
export const CURRENCY_SYMBOLS = '\\$\u00a2-\u00a5\u0e3f\u20a0-\u20cf';

// Superscript suffixes stay attached on the left. Exclude ⁽ so the following space never lands inside an opening parenthesis
// \u2120 and \u2122 (SM, TM) belong here too: their NFKD decomposition is tagged <super>. \u00ae (R) has no decomposition but renders raised and attaches to the mark before it
// Characters: ® ⁰ ¹ ² ³ ⁴ ⁵ ⁶ ⁷ ⁸ ⁹ ⁱ ⁿ ⁺ ⁻ ⁼ ⁾ ℠ ™
export const SUPERSCRIPT_SUFFIXES = '\u00ae\u00b2\u00b3\u00b9\u2070\u2071\u2074-\u207c\u207e\u207f\u2120\u2122';

export const CJK = `${CJK_RADICALS_SUPPLEMENT}${KANGXI_RADICALS}${HIRAGANA}${KATAKANA_NO_MIDDLE_DOT}${BOPOMOFO}${ENCLOSED_CJK_LETTERS_AND_MONTHS}${CJK_UNIFIED_IDEOGRAPHS_EXTENSION_A}${CJK_UNIFIED_IDEOGRAPHS}${CJK_COMPATIBILITY_IDEOGRAPHS}`;

// Basic character classes
export const AN = 'A-Za-z0-9';
export const A = 'A-Za-z';

// Operators. No + because every plus in CJK contact is decided by an affix or by plus reading, which both run before the operator rules
export const OPERATORS = '\\*=&\\-';
export const GRADE_OPERATORS = '\\+\\-\\*'; // For single letter grades

// Characters: ` " ״
export const QUOTES = '\`"\u05f4'; // Backtick, straight quote, Hebrew punctuation

// Brackets. Each rule uses a different set
export const LEFT_BRACKETS_BASIC = '\\(\\[\\{'; // For AN_LEFT_BRACKET
export const RIGHT_BRACKETS_BASIC = '\\)\\]\\}'; // For RIGHT_BRACKET_AN and ANS_OPERATOR_CJK
// Characters: ( [ { < > “
export const LEFT_BRACKETS_EXTENDED = '\\(\\[\\{<>\u201c'; // For CJK_LEFT_BRACKET (includes angle brackets + curly quote)
// Characters: ) ] } < > ”
export const RIGHT_BRACKETS_EXTENDED = '\\)\\]\\}<>\u201d'; // For RIGHT_BRACKET_CJK

// ANS extended sets. The two sets are not identical, see the inline notes
// Both ranges start at \u00a1, one past NBSP (\u00a0), so an NBSP is in no character class at all. That inertness is load-bearing: an NBSP already separates the runs it sits between,
// so no rule matches across it and none fires. pangu therefore never rewrites an author's NBSP, it only inserts a space where one is genuinely missing. See ADR 0009
export const ANS_CJK_AFTER = `${A}${GREEK_AND_COPTIC}0-9@%\\^&\\*\\-\\+\\\\=${LATIN_1_SUPPLEMENT_AFTER_NBSP}${NUMBER_FORMS}${DINGBATS}${LETTERLIKE_SYMBOLS}${CURRENCY_SYMBOLS}`; // Has @, no punctuation
export const ANS_BEFORE_CJK = `${A}${GREEK_AND_COPTIC}0-9%\\^&\\*\\-\\+\\\\=${LATIN_1_SUPPLEMENT_AFTER_NBSP}${NUMBER_FORMS}${DINGBATS}${LETTERLIKE_SYMBOLS}${CURRENCY_SYMBOLS}${SUPERSCRIPT_SUFFIXES}`; // No @ symbol

// Common directory names in Unix and project paths
// prettier-ignore
export const FILE_PATH_DIRS = 'home|root|usr|etc|var|opt|tmp|dev|mnt|proc|sys|bin|boot|lib|media|run|sbin|srv|node_modules|path|project|src|dist|test|tests|docs|templates|assets|public|static|config|scripts|tools|build|out|target|your|\\.claude|\\.git|\\.vscode';
export const FILE_PATH_CHARS = '[A-Za-z0-9_\\-\\.@\\+\\*]+';

// Unix absolute paths: system directories and common project paths, for example /home, /usr/bin, /etc/nginx.conf, /.bashrc, /node_modules/@babel/core, /path/to/your/project
export const UNIX_ABSOLUTE_FILE_PATH = new RegExp(`/(?:\\.?(?:${FILE_PATH_DIRS})|\\.(?:[A-Za-z0-9_\\-]+))(?:/${FILE_PATH_CHARS})*`);

// Unix relative paths that are common in documentation and blog posts, for example src/main.py, dist/index.js, test/spec.js, ./.claude/CLAUDE.md, templates/*.html
export const UNIX_RELATIVE_FILE_PATH = new RegExp(`(?:\\./)?(?:${FILE_PATH_DIRS})(?:/${FILE_PATH_CHARS})+`);

// Windows paths: C:\Users\name\, D:\Program Files\, C:\Windows\System32
export const WINDOWS_FILE_PATH = /[A-Z]:\\(?:[A-Za-z0-9_\-\. ]+\\?)+/;

export const ANY_CJK = new RegExp(`[${CJK}]`);

// A punctuation run after CJK gets a trailing space and never converts to full-width. Space only when CJK, a letter, or a digit follows, so nothing changes at the end of the text
export const CJK_PUNCTUATION = new RegExp(`([${CJK}])([!;,\\?:]+)(?=[${CJK}${AN}])`, 'g');
// A punctuation run directly before CJK gets a space after it, whatever sits on its left (no left anchor). An already-typed 'CJK ,CJK' shape is a typo, not preserved. See ADR 0007
// CJK_PUNCTUATION still owns colon and punctuation before letters and digits
// Only the last mark of a run decides where the space goes, so the pattern matches that one mark and has nothing to repeat
export const PUNCTUATION_CJK = new RegExp(`([!;,\\?])(?=[${CJK}])`, 'g');
// A straight quote may close a quotation that began in another text node. Require another straight quote later in this string. A single quote after a colon usually
// closes a string, so it opens only when CJK, a letter, or a digit follows it. The emoticon rules already handled frowns. See ADR 0038
export const CJK_COLON_OPENER = new RegExp(`[${CJK}]:(?=[(\\[\u201c]|"[^"]*"|'[${CJK}${AN}])`, 'g');

// Tilde has its own rule so ~= stays intact. Space only when CJK, a letter, or a digit follows
export const CJK_TILDE = new RegExp(`([${CJK}])(~+)(?=[${CJK}${AN}])`, 'g');
export const CJK_TILDE_EQUALS = new RegExp(`([${CJK}])(~=)`, 'g');

// Space a single period between two CJK characters. File extensions and paths stay tight, and DOTS_CJK already handled dot runs
export const CJK_PERIOD = new RegExp(`([${CJK}])(\\.)(?=[${CJK}])`, 'g');
export const AN_PERIOD_CJK = new RegExp(`([${AN}])(\\.)([${CJK}])`, 'g');

export const AN_COLON_CJK = new RegExp(`([${AN}])(:)([${CJK}])`, 'g');
// An emoticon is one unit that is spaced from CJK. A ( mouth that closes on its line before any other parenthesis opens a parenthetical instead, and a letter mouth before a letter or digit starts a
// word. See ADR 0036
export const EMOTICON = `:-?\\)|:-?\\((?![^()\\n]*\\))|:[DPp](?![${AN}])`;
export const CJK_EMOTICON = new RegExp(`([${CJK}])(${EMOTICON})`, 'g');
export const EMOTICON_CJK = new RegExp(`(${EMOTICON})([${CJK}])`, 'g');

// Characters: . …
// The last two dots of a run are enough to place the space, so the pattern has nothing to repeat
export const DOTS_CJK = new RegExp(`(\\.\\.|\u2026)([${CJK}])`, 'g');

// The quote class deliberately excludes ' because single quotes have their own rules
export const CJK_QUOTE = new RegExp(`([${CJK}])([${QUOTES}])`, 'g');
export const QUOTE_CJK = new RegExp(`([${QUOTES}])([${CJK}])`, 'g');
// The content class is [\s\S] rather than . so a quoted segment that spans a line break still pairs with its own closing quote. HTML source wrapping puts newlines mid-sentence, and with . that
// closing quote is unreachable, so the scan resyncs on the next quote, pairs closing-to-opening and strips the spaces outside the quotes instead of inside
// The lookahead skips an opening quote that nothing closes
export const FIX_QUOTE_ANY_QUOTE = new RegExp(`([${QUOTES}]+)(?=[^${QUOTES}]*?[${QUOTES}])[ ]*([\\s\\S]+?)(?:(?<! )[ ]+)?([${QUOTES}]+)`, 'g');
// Curly quotes only: CJK_QUOTE, QUOTE_CJK, and FIX_QUOTE_ANY_QUOTE already handle straight quotes
// Quote: ”
export const QUOTE_AN = new RegExp(`([\u201d])([${AN}])`, 'g');

// A straight quote between CJK and AN (CJK"AN) reads as closing a quoted CJK phrase, so the space goes after the quote
export const CJK_QUOTE_AN = new RegExp(`([${CJK}])(")([${AN}])`, 'g');

export const CJK_SINGLE_QUOTE_BUT_POSSESSIVE = new RegExp(`([${CJK}])('[^s])`, 'g');
export const SINGLE_QUOTE_CJK = new RegExp(`(')([${CJK}])`, 'g');
// A possessive has no letter or digit after its s, so 'string' is a quotation
export const FIX_POSSESSIVE_SINGLE_QUOTE = new RegExp(`([${AN}${CJK}])( )('s)(?![${AN}])`, 'g');
// Single quotes that open and close on one line. After a letter or digit, a quote never opens a quotation: 35\u00b023' is arcminutes, 5' is a prime, don't has an apostrophe
// Neither does a possessive (CJK's). The exception is the prefix of a Python or SQL string literal that holds only CJK (u'CJK', N'CJK')
export const SINGLE_QUOTE_CONTENT = new RegExp(`(?:(?<![${AN}])(?<![${CJK}](?='s(?![${AN}])))|(?<=(?<![${AN}'])[uUN])(?='[${CJK}]+:?'))'([^'\\n]+)'`, 'g');

// Legacy name: the run between the two hashes is CJK only, the ANS in the name has never matched
export const HASH_ANS_CJK_HASH = new RegExp(`([${CJK}])(#)([${CJK}]+)(#)([${CJK}])`, 'g');
// The negated class is the "something is glued to this #, so it is a hashtag" guard, so it has to reject an NBSP the same way it rejects a space. It stays a literal pair rather than \S because \S
// also excludes zero-width characters like U+FEFF, and treating those as a gap would drop the space entirely and leave the runs flush
// Non-breaking space: [ ] (U+00A0)
export const CJK_HASH = new RegExp(`([${CJK}])(#([^ \\u00a0]))`, 'g');
// Non-breaking space: [ ] (U+00A0). A hashtag right after a slash in a list (/#tag) is a hashtag, not a C# shape
export const HASH_CJK = new RegExp(`(([^ \\u00a0/])#)([${CJK}])`, 'g');

export const PRODUCT_NAME = 'Apple TV|CATCHPLAY|[Dd]iscovery|Disney|ESPN|Fitness|iCloud|mo ?店|Paramount|PS';
export const PRODUCT_NAME_IN_CJK = '公視|影劇館';
export const PRODUCT_TIER = 'Pro';
export const CREDIT_RATING = '(?:tw)?(?:AA|BBB|BB|CCC)|tw[AB]';
export const MULTI_LETTER_BLOOD_TYPE = 'AB|RhD|Rh';

// Product names and tiers take + only; credit ratings and blood types take + or -
export const NAME_SUFFIX = `(?:(?<![A-Za-z0-9])(?:(?:${PRODUCT_NAME}|${PRODUCT_TIER})\\+|(?:${CREDIT_RATING}|${MULTI_LETTER_BLOOD_TYPE})[+-])|(?:${PRODUCT_NAME_IN_CJK})\\+)`;
export const NAME_SUFFIX_AT_END = new RegExp(`${NAME_SUFFIX}$`);

// A closing mark follows the suffix tight; a word or an opening bracket keeps its boundary space
export const CLOSING_AFTER_SUFFIX = /[/)\]}\uff09\u3011\u3015\u3009\u300b\u300d\u300f\uff0c\u3002\u3001\uff1b\uff1a\uff01\uff1f]/;

// The operator set is - * = & only (no + | / < >). Only direct CJK contact makes a symbol an operator: a symbol between two half-width characters binds them into a joiner token (A-B, a=1, S&P)
// and never gets spaces, so there is deliberately no between-half-width rule here
// A bracket also counts as the half-width side: ]-CJK and CJK-( read as an operator whose operand is the bracketed run
// Listed name suffixes keep their signs attached
// An asterisk before a square bracket opens a bracket glob (*[0-9].log), so it stays tight against the bracket. See ADR 0033
export const CJK_OPERATOR_ANS = new RegExp(`([${CJK}])(?!\\*\\[)([${OPERATORS}])([${AN}${LEFT_BRACKETS_BASIC}])`, 'g');
export const ANS_OPERATOR_CJK = new RegExp(`([${AN}${RIGHT_BRACKETS_BASIC}])([${OPERATORS}])(?<!${NAME_SUFFIX})([${CJK}])`, 'g');

// Hyphen patterns, decided per line like the pipe. Only a hyphen between a closing and an opening bracket flips, since no word connector sits there (CJK-CJK[A]-(A) reads CJK - CJK [A] - (A))
export const HYPHEN_CJK_CONTACT = new RegExp(`[${CJK}]\\-|\\-[${CJK}]`);
export const HYPHEN_SEPARATOR = new RegExp(`(?<=[${RIGHT_BRACKETS_BASIC}])\\-(?=[${LEFT_BRACKETS_BASIC}])`, 'g');

// Pipe patterns for separator vs joiner-token behavior, decided per line
export const PIPE_CJK_CONTACT = new RegExp(`[${CJK}]\\||\\|[${CJK}]`);
export const PIPE_SEPARATOR = /([^\s|])[ ]*(\|+)[ ]*(?=[^\s|])/g;

// Plus patterns for separator vs joiner-token behavior, decided per line like the pipe. The separator matches a solitary plus only: a space-adjacent plus is decided and a ++ run is a preserved
// pattern (C++, i++). Common Chinese full-width punctuation also keeps an adjacent plus tight, even when another plus flips the line, since a word before an opening one may be a name (A+\uff08CJK+\uff09)
export const PLUS_CJK_CONTACT = new RegExp(`[${CJK}]\\+|\\+[${CJK}]`);
// Characters: ，。；：！？、（）「」『』【】《》
// prettier-ignore
export const PLUS_SEPARATOR = /(?<=[^\s+\uff0c\u3002\uff1b\uff1a\uff01\uff1f\u3001\uff08\uff09\u300c\u300d\u300e\u300f\u3010\u3011\u300a\u300b])\+(?=[^\s+\uff0c\u3002\uff1b\uff1a\uff01\uff1f\u3001\uff08\uff09\u300c\u300d\u300e\u300f\u3010\u3011\u300a\u300b])/g;
// A closing bracket cannot carry a name suffix. Before a full-width opener, put the separator space on the closing-bracket side only
// Characters: （「『【《
export const RIGHT_BRACKET_PLUS_FULL_WIDTH_LEFT_BRACKET = new RegExp(`(?<=[${RIGHT_BRACKETS_BASIC}])\\+(?=[\\uff08\\u300c\\u300e\\u3010\\u300a])`, 'g');

// Single-letter grades (A+, B-, C*) before CJK get the space after the symbol, not before. The \b keeps the letter single, not the tail of a longer word
export const SINGLE_LETTER_GRADE_CJK = new RegExp(`\\b([${A}])([${GRADE_OPERATORS}])([${CJK}])`, 'g');

// Affix readings attach a symbol to its half-width side at a CJK boundary, overriding the operator reading
// Sign: + attaches to following digits (+886). A hyphen before digits is not a sign: CJK-N falls to CJK_OPERATOR_ANS, because year ranges and site-title separators outnumber glued negative
// numbers. See ADR 0015
export const CJK_SIGN_DIGIT = new RegExp(`([${CJK}])(\\+)([0-9])`, 'g');
// Flag: - attaches to a following single lowercase letter (-m). [a-z] keeps a capitalized word on the operator reading, and the trailing \b keeps a longer lowercase word there too
export const CJK_HYPHEN_FLAG = new RegExp(`([${CJK}])(\\-)([a-z])\\b`, 'g');
// Suffix: + attaches to a preceding whole digit run (18+, 100+, 3.5+). The \b keeps a digit that ends a word (S24+, HDR10+) on the separator reading, see plus reading. Word suffixes are decided
// by the name list during plus reading. See ADR 0024
export const DIGIT_PLUS_CJK = new RegExp(`\\b([0-9]+)(\\+)([${CJK}])`, 'g');

// < and > as comparison operators, not brackets
export const CJK_LESS_THAN = new RegExp(`([${CJK}])(<)([${AN}])`, 'g');
export const LESS_THAN_CJK = new RegExp(`([${AN}])(<)([${CJK}])`, 'g');
export const CJK_GREATER_THAN = new RegExp(`([${CJK}])(>)([${AN}])`, 'g');
export const GREATER_THAN_CJK = new RegExp(`([${AN}])(>)([${CJK}])`, 'g');

// Bracket patterns: ( ) [ ] { } plus < >, which also act as comparison operators
// The curly quotes \u201c and \u201d appear in CJK_LEFT_BRACKET/RIGHT_BRACKET_CJK, but the paired-quote patterns handle them primarily
// Legacy names: the two ..._BRACKET_... rules below hold only \u201c and \u201d in their "bracket" classes and have never matched a real bracket. Real brackets belong to CJK_LEFT_BRACKET,
// RIGHT_BRACKET_CJK, AN_LEFT_BRACKET, and RIGHT_BRACKET_AN
export const CJK_LEFT_BRACKET = new RegExp(`([${CJK}])([${LEFT_BRACKETS_EXTENDED}])`, 'g');
export const RIGHT_BRACKET_CJK = new RegExp(`([${RIGHT_BRACKETS_EXTENDED}])([${CJK}])`, 'g');
// Quotes: “ ”
export const ANS_CJK_LEFT_BRACKET_ANY_RIGHT_BRACKET = new RegExp(`([${AN}${CJK}])[ ]*([\u201c])([${AN}${CJK}\\-_ ]+)([\u201d])`, 'g');
// Quotes: “ ”
export const LEFT_BRACKET_ANY_RIGHT_BRACKET_ANS_CJK = new RegExp(`([\u201c])([${AN}${CJK}\\-_ ]+)([\u201d])[ ]*([${AN}${CJK}])`, 'g');
// Some input habits type both quotes of a pair as closing curly quotes (\u201d): the shape CJK\u201dCJK\u201d appears where CJK\u201cCJK\u201d was meant
// A \u201d only opens a \u201d...\u201d pair when no unclosed \u201c precedes it on the line (the first lookbehind), otherwise it closes that \u201c
// That lookbehind goes after the opener: before it, Safari scans back to the line start from every letter, digit, and CJK character, while V8 checks for the opener first
// Runs after RIGHT_BRACKET_CJK, so the [ ]* after the opener strips the space that rule just added inside the pair
// Not portable as a plain regex: the lookbehind is variable-length, which Python `re` and Go `regexp` reject. A port to those engines has to track the unclosed \u201c in code instead
// Quotes: “ ”
export const ANS_CJK_RIGHT_QUOTE_ANY_RIGHT_QUOTE = new RegExp(
  `([${AN}${CJK}])[ ]*([\u201d])(?<![\u201c][^\u201c\u201d\n]*\u201d)(?=[${AN}${CJK}\\-_ ]+?\u201d)[ ]*([${AN}${CJK}\\-_ ]+?)(?:(?<! )[ ]+)?([\u201d])`,
  'g',
);

// A bracket that is empty or holds one letter, one digit, or a Roman numeral stays tight (`foo()`, `O(n)`, `Fe(III)`). See ADR 0041
// A dotted name keeps its call parenthesis tight (`Math.floor(x)`, `array.map(fn)`), a bare name does not (`foo (bar)`)
// The lookbehind goes after the bracket: before it, Safari scans back over the whole run from every letter and digit in it, while V8 checks for the bracket first
// Not portable as a plain regex: the lookbehind is variable-length, which Python `re` and Go `regexp` reject. A port to those engines has to detect the preceding dot in code instead
export const AN_LEFT_BRACKET = new RegExp(`([${AN}])([${LEFT_BRACKETS_BASIC}])(?<!\\.[${AN}]*[${LEFT_BRACKETS_BASIC}])(?![ ]*(?:(?:[${AN}]|[IVX]+)[ ]*)?[${RIGHT_BRACKETS_BASIC}])`, 'g');
export const RIGHT_BRACKET_AN = new RegExp(`([${RIGHT_BRACKETS_BASIC}])([${AN}])`, 'g');

export const CJK_UNIX_ABSOLUTE_FILE_PATH = new RegExp(`([${CJK}])(${UNIX_ABSOLUTE_FILE_PATH.source})`, 'g');
export const CJK_UNIX_RELATIVE_FILE_PATH = new RegExp(`([${CJK}])(${UNIX_RELATIVE_FILE_PATH.source})`, 'g');
export const CJK_WINDOWS_PATH = new RegExp(`([${CJK}])(${WINDOWS_FILE_PATH.source})`, 'g');

// These two find a slash before CJK first and only then look back for the path. Matching from the path start would rescan the rest of a long path from every directory name in it
// Not portable as a plain regex: the lookbehind is variable-length, which Python `re` and Go `regexp` reject
export const UNIX_ABSOLUTE_FILE_PATH_SLASH_CJK = new RegExp(`(/)([${CJK}])(?<=${UNIX_ABSOLUTE_FILE_PATH.source}/[${CJK}])`, 'g');
export const UNIX_RELATIVE_FILE_PATH_SLASH_CJK = new RegExp(`(/)([${CJK}])(?<=${UNIX_RELATIVE_FILE_PATH.source}/[${CJK}])`, 'g');

export const CJK_ANS = new RegExp(`([${CJK}])(?![${SUPERSCRIPT_SUFFIXES}])([${ANS_CJK_AFTER}])(?<!${NAME_SUFFIX})`, 'g');
export const ANS_CJK = new RegExp(`([${ANS_BEFORE_CJK}])([${CJK}])`, 'g');

export const S_A = new RegExp(`(%)([${A}])`, 'g');

// \u00a9 is a sign before a year, not a prefix on it: `\u00a9` + digits reads with a space after the sign
export const COPYRIGHT_DIGIT = /(\u00a9)([0-9])/g;

// Characters: · • ‧
// A run of middle dots is a mask (card number), not a name separator, so only a lone dot converts
// A dot spaced by a space or &nbsp; is a separator the author chose, so only a tight one converts
export const MIDDLE_DOT = /(?<![ \u00a0\u00b7\u2022\u2027])[\u00b7\u2022\u2027](?![ \u00a0\u00b7\u2022\u2027])/g;

// A bare unpaired non-void tag amid prose is a tag mention, not markup: it reads as one unit and is spaced from CJK it directly touches
// A trailing self-closing slash is still bare, but void elements render on their own (<br> or <hr>), so they stay markup even unpaired
export const VOID_HTML_TAGS: ReadonlySet<string> = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'param', 'source', 'track', 'wbr']);
export const BARE_HTML_TAG = /^<([a-zA-Z][a-zA-Z0-9-]*)\s*\/?>$/;
export const CLOSING_HTML_TAG = /<\/([a-zA-Z][a-zA-Z0-9-]*)/g;

export const CJK_HTML_TAG_MENTION = new RegExp(`([${CJK}])(?=\uE004)`, 'g');
export const HTML_TAG_MENTION_CJK = new RegExp(`(?<=\uE005)([${CJK}])`, 'g');

// A URL reads as one unit: nothing inside it is modified, and it is spaced from CJK on its left. Scheme-anchored only, and CJK characters continue the URL (/wiki/\u4e2d\u6587), so CJK
// prose written tight after a URL stays tight. The body ends at the Private Use Area too, so a URL never swallows a placeholder. See ADR 0026
export const HTTP_URL = /(?<![A-Za-z0-9])https?:\/\/[^\s<>"`\u3000-\u303f\uff00-\uffef\u2018\u2019\u201c\u201d\u2026\ue000-\uf8ff]+/g;
// Trailing half-width punctuation and an unbalanced closing parenthesis belong to the prose, not the URL
const HTTP_URL_TRAILING_PUNCTUATION = /[.,;:!?'"]/;
export const CJK_HTTP_URL = new RegExp(`([${CJK}])(?=\uE00A)`, 'g');

// spaceHtml() reads a string the way the HTML tokenizer does. All sticky or resumed from lastIndex, so a long or unclosed construct is scanned once. See ADR 0040
export const HTML_TAG_OPEN = /<(\/?)([A-Za-z][^\t\n\f\r />]*)/y;
// A quote starts a value only right after =, so a stray quote elsewhere is just part of a name. A quoted value with no closing quote runs to the end of the string
export const HTML_ATTRIBUTE = /[\t\n\f\r /]*([^\t\n\f\r />][^\t\n\f\r />=]*)(?:[\t\n\f\r ]*=[\t\n\f\r ]*(?:"([^"]*)(?:"|$)|'([^']*)(?:'|$)|([^\t\n\f\r >]*)))?/y;
export const HTML_TAG_CLOSE = /([\t\n\f\r /]*)>/y;
export const HTML_COMMENT_END = /--!?>/g;
export const HTML_MARKUP_OPEN = /<[A-Za-z/!?]/g;
export const HTML_TEXT_ATTRIBUTES: ReadonlySet<string> = new Set(['alt', 'aria-description', 'aria-label', 'placeholder', 'title']);
// Elements whose content is not markup. title is the one spacePage() spaces
export const HTML_RAW_TEXT_ELEMENTS = /^(script|style|textarea|title|iframe|xmp|noembed|noframes|plaintext)$/;
// The other elements that spacePage() never writes inside, see DomWalker.ignoredTags
export const HTML_SKIPPED_ELEMENTS = /^(code|kbd|pre|samp|tt|rt|rp)$/;
// Numeric references, names ending in a semicolon, and the names that browsers also read without one, a list that HTML has frozen
export const HTML_CHARACTER_REFERENCE =
  /&(?:#[xX]([0-9A-Fa-f]+);?|#([0-9]+);?|([A-Za-z][A-Za-z0-9]*);|(?:AMP|amp|LT|lt|GT|gt|QUOT|quot|COPY|copy|REG|reg|[AEIOUYaeiouy]?acute|[AEIOUaeiou](?:circ|grave)|[AEIOUaeiouy]?uml|[ANOano]tilde|[Aa]ring|AElig|aelig|szlig|[Cc]?cedil|[Oo]slash|ETH|eth|THORN|thorn|nbsp|iexcl|cent|pound|curren|yen|brvbar|sect|ordf|laquo|not|shy|macr|deg|plusmn|sup[123]|micro|para|middot|ordm|raquo|frac(?:12|14|34)|iquest|times|divide))/g;
// The names that text spacing reads as their character. Any other reference is kept whole, and nothing is spaced against it
export const HTML_NAMED_REFERENCES: ReadonlyMap<string, string> = new Map([
  ['amp', '&'],
  ['lt', '<'],
  ['gt', '>'],
  ['quot', '"'],
  ['apos', "'"],
  ['nbsp', '\u00a0'],
  ['middot', '\u00b7'],
  ['hellip', '\u2026'],
  ['ldquo', '\u201c'],
  ['rdquo', '\u201d'],
]);

// Strip only literal spaces just inside each bracket pair. Keep author-supplied non-breaking spaces (ADR 0009)
export const BRACKET_PATTERNS = [
  { pattern: /<([^<>]*)>/g, open: '<', close: '>' },
  { pattern: /\(([^()]*)\)/g, open: '(', close: ')' },
  { pattern: /\[([^\[\]]*)\]/g, open: '[', close: ']' },
  { pattern: /\{([^{}]*)\}/g, open: '{', close: '}' },
] as const;

// Any placeholder that spaceText() makes. Every PlaceholderReplacer it creates needs a name in this shape and delimiters in this range
const PLACEHOLDER = /[\ue000-\ue00b][A-Z_]+_[0-9]+[\ue000-\ue00b]/;

// We use characters from Unicode's Private Use Area (U+E000-U+F8FF) as delimiters to make placeholders unlikely to collide with ordinary text
export class PlaceholderReplacer {
  private static patternCache = new Map<string, RegExp>();

  private items: string[] = [];
  private readonly pattern: RegExp;

  constructor(
    private readonly placeholder: string,
    private readonly startDelimiter: string,
    private readonly endDelimiter: string,
  ) {
    const cacheKey = `${startDelimiter}${placeholder}${endDelimiter}`;
    let pattern = PlaceholderReplacer.patternCache.get(cacheKey);
    if (!pattern) {
      const escapedStart = this.startDelimiter.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const escapedEnd = this.endDelimiter.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      pattern = new RegExp(`${escapedStart}${this.placeholder}(\\d+)${escapedEnd}`, 'g');
      PlaceholderReplacer.patternCache.set(cacheKey, pattern);
    }
    this.pattern = pattern;
  }

  public store(item: string) {
    const index = this.items.length;
    this.items.push(item);
    return `${this.startDelimiter}${this.placeholder}${index}${this.endDelimiter}`;
  }

  public restore(text: string) {
    if (this.items.length === 0) {
      return text;
    }
    return text.replace(this.pattern, (_match, index: string) => {
      return this.items[parseInt(index, 10)] || '';
    });
  }
}

export class Pangu {
  public readonly version: string = '11.1.0';

  public spaceText(text: string) {
    if (typeof text !== 'string') {
      console.warn(`[pangu] spaceText(text) only accepts string but got ${typeof text}`);
      return text;
    }

    if (text.length <= 1 || !ANY_CJK.test(text)) {
      return text;
    }

    // Restoring would replace a placeholder that the text itself holds, and many of them multiply its length. No ordinary text holds one
    if (PLACEHOLDER.test(text)) {
      return text;
    }

    let newText = text;

    // Hide backtick content from the quote rules; the backticks themselves still get spacing
    const backtickManager = new PlaceholderReplacer('BACKTICK_CONTENT_', '\uE000', '\uE001');
    newText = newText.replace(/`([^`]+)`/g, (_match, content: string) => {
      return `\`${backtickManager.store(content)}\``;
    });

    // Hide every URL from the rules
    const urlManager = new PlaceholderReplacer('HTTP_URL_PLACEHOLDER_', '\uE00A', '\uE00B');
    newText = newText.replace(HTTP_URL, (match) => {
      const url = this.trimHttpUrl(match);
      return urlManager.store(url) + match.slice(url.length);
    });

    const htmlTagManager = new PlaceholderReplacer('HTML_TAG_PLACEHOLDER_', '\uE002', '\uE003');
    const mentionedTagManager = new PlaceholderReplacer('HTML_TAG_MENTION_', '\uE004', '\uE005');

    if (newText.includes('<')) {
      // Matches only opening, closing, and self-closing tags with a real tag name, so stray < > content is not read as a tag
      const HTML_TAG_PATTERN = /<\/?[a-zA-Z][a-zA-Z0-9-]*(?:\s+[^>]*)?>/g;

      // Tag names whose closing tag appears anywhere in the text: their opening tags are paired markup
      const closedTagNames = new Set<string>();
      for (const closingTag of newText.matchAll(CLOSING_HTML_TAG)) {
        closedTagNames.add(closingTag[1]!.toLowerCase());
      }

      // Hide every real tag behind a placeholder, so its attribute values stay as written. See ADR 0039
      // No tag ends after the last >, so stop there instead of scanning to the end of the text from every unclosed <a
      const tagSearchEnd = newText.lastIndexOf('>') + 1;
      const taggedText = newText.slice(0, tagSearchEnd).replace(HTML_TAG_PATTERN, (match) => {
        const bareTag = match.match(BARE_HTML_TAG);
        if (bareTag) {
          const tagName = bareTag[1]!.toLowerCase();
          if (!VOID_HTML_TAGS.has(tagName) && !closedTagNames.has(tagName)) {
            return mentionedTagManager.store(match);
          }
        }
        return htmlTagManager.store(match);
      });
      newText = taggedText + newText.slice(tagSearchEnd);
    }

    // Middle dots go before the spacing rules, which would space a tight \u00b7 as ANS
    newText = newText.replace(MIDDLE_DOT, '・');

    // Dot runs go first, before the single-period rule
    newText = newText.replace(DOTS_CJK, '$1 $2');

    // Emoticons go before the punctuation rules, which would read the colon of a letter mouth as a label colon
    newText = newText.replace(CJK_EMOTICON, '$1 $2');
    newText = newText.replace(EMOTICON_CJK, '$1 $2');

    newText = newText.replace(CJK_PUNCTUATION, '$1$2 ');
    newText = newText.replace(CJK_COLON_OPENER, '$& ');
    newText = newText.replace(PUNCTUATION_CJK, '$1 ');
    newText = newText.replace(CJK_TILDE, '$1$2 ');
    newText = newText.replace(CJK_TILDE_EQUALS, '$1 $2 ');
    newText = newText.replace(CJK_PERIOD, '$1$2 ');
    newText = newText.replace(AN_PERIOD_CJK, '$1$2 $3');
    newText = newText.replace(AN_COLON_CJK, '$1$2 $3');

    newText = newText.replace(CJK_QUOTE, '$1 $2');
    newText = newText.replace(QUOTE_CJK, '$1 $2');
    newText = newText.replace(FIX_QUOTE_ANY_QUOTE, '$1$2$3');

    newText = newText.replace(QUOTE_AN, '$1 $2');
    newText = newText.replace(CJK_QUOTE_AN, '$1$2 $3');

    newText = newText.replace(FIX_POSSESSIVE_SINGLE_QUOTE, "$1's");

    // A quotation keeps its quotes tight on the inside, so hide its content before the single-quote rules run
    const singleQuoteContentManager = new PlaceholderReplacer('SINGLE_QUOTE_CONTENT_', '\uE006', '\uE007');

    newText = newText.replace(SINGLE_QUOTE_CONTENT, (_match, content: string) => {
      return `'${singleQuoteContentManager.store(content)}'`;
    });

    newText = newText.replace(CJK_SINGLE_QUOTE_BUT_POSSESSIVE, '$1 $2');
    newText = newText.replace(SINGLE_QUOTE_CJK, '$1 $2');

    newText = singleQuoteContentManager.restore(newText);

    // HASH_ANS_CJK_HASH pattern needs at least 5 characters
    if (newText.length >= 5) {
      newText = newText.replace(HASH_ANS_CJK_HASH, '$1 $2$3$4 $5');
    }
    newText = newText.replace(CJK_HASH, '$1 $2');
    newText = newText.replace(HASH_CJK, '$1 $3');

    // Protect compound words from operator spacing
    const compoundWordManager = new PlaceholderReplacer('COMPOUND_WORD_PLACEHOLDER_', '\uE008', '\uE009');

    // Hyphen-joined alphanumeric runs that read as one name, for example state-of-the-art, GPT-4o, claude-4-opus. Qualifies when a part carries a lowercase letter, or when the hyphen joins an
    // all-letters part to an all-digits part (GPT-5), or a letters-plus-digits part to anything (GPT4o-mini). An all-uppercase pair like ABC-DEF does not qualify
    const COMPOUND_WORD_PATTERN = /\b(?:[A-Z0-9]*[a-z][A-Za-z0-9]*-[A-Za-z0-9]+|[A-Za-z0-9]+-[A-Z0-9]*[a-z][A-Za-z0-9]*|[A-Za-z]+-[0-9]+|[A-Za-z]+[0-9]+-[A-Za-z0-9]+)(?:-[A-Za-z0-9]+)*\b/g;

    newText = newText.replace(COMPOUND_WORD_PATTERN, (match) => {
      return compoundWordManager.store(match);
    });

    // Single-letter grades run before the general operator rules so A+CJK becomes A+ CJK, not A + CJK
    newText = newText.replace(SINGLE_LETTER_GRADE_CJK, '$1$2 $3');

    // Affix readings run before the operator rules so the symbol stays attached to its half-width side
    newText = newText.replace(CJK_SIGN_DIGIT, '$1 $2$3');
    newText = newText.replace(CJK_HYPHEN_FLAG, '$1 $2$3');
    newText = newText.replace(DIGIT_PLUS_CJK, '$1$2 $3');

    // Decide pluses and hyphens per line after affixes and before the operator rules separate them from CJK
    newText = newText
      .split('\n')
      .map((line) => {
        // One plus touching CJK makes every undecided plus on the line a separator (CJK+A+A). Listed names still trigger this reading (Disney+CJK A+B)
        if (PLUS_CJK_CONTACT.test(line)) {
          line = line.replace(PLUS_SEPARATOR, (_match, offset: number) => {
            // Read through compound placeholders to recognize names such as non-Disney+ and foo-Apple TV+
            // No name contains a plus, so look back only as far as the previous one
            const previousPlusEnd = line.lastIndexOf('+', offset - 1) + 1;
            if (!NAME_SUFFIX_AT_END.test(compoundWordManager.restore(line.slice(previousPlusEnd, offset + 1)))) {
              return ' + ';
            }
            return CLOSING_AFTER_SUFFIX.test(line[offset + 1] ?? '') ? '+' : '+ ';
          });
        }
        line = line.replace(RIGHT_BRACKET_PLUS_FULL_WIDTH_LEFT_BRACKET, ' +');

        return HYPHEN_CJK_CONTACT.test(line) ? line.replace(HYPHEN_SEPARATOR, ' - ') : line;
      })
      .join('\n');

    newText = newText.replace(CJK_OPERATOR_ANS, '$1 $2 $3');
    newText = newText.replace(ANS_OPERATOR_CJK, '$1 $2 $3');

    newText = newText.replace(CJK_LESS_THAN, '$1 $2 $3');
    newText = newText.replace(LESS_THAN_CJK, '$1 $2 $3');
    newText = newText.replace(CJK_GREATER_THAN, '$1 $2 $3');
    newText = newText.replace(GREATER_THAN_CJK, '$1 $2 $3');

    newText = newText.replace(CJK_UNIX_ABSOLUTE_FILE_PATH, '$1 $2');
    newText = newText.replace(CJK_UNIX_RELATIVE_FILE_PATH, '$1 $2');
    newText = newText.replace(CJK_WINDOWS_PATH, '$1 $2');

    newText = newText.replace(UNIX_ABSOLUTE_FILE_PATH_SLASH_CJK, '$1 $2');
    newText = newText.replace(UNIX_RELATIVE_FILE_PATH_SLASH_CJK, '$1 $2');

    // Pipe reading is per line: a pipe in direct CJK contact makes every pipe on the line a separator with spaces on both sides (CJK | CJK, as in concatenated page titles)
    // A line whose pipes touch no CJK keeps them tight as joiner tokens (x|y, ps aux|grep node)
    newText = newText
      .split('\n')
      .map((line) => (PIPE_CJK_CONTACT.test(line) ? line.replace(PIPE_SEPARATOR, '$1 $2 ') : line))
      .join('\n');

    // A pipe/plus separator space can land just inside a closing quote; re-strip so the first pass already emits what a second pass would (idempotency)
    newText = newText.replace(FIX_QUOTE_ANY_QUOTE, '$1$2$3');

    newText = compoundWordManager.restore(newText);

    newText = newText.replace(CJK_LEFT_BRACKET, '$1 $2');
    newText = newText.replace(RIGHT_BRACKET_CJK, '$1 $2');
    newText = newText.replace(ANS_CJK_LEFT_BRACKET_ANY_RIGHT_BRACKET, '$1 $2$3$4');
    newText = newText.replace(LEFT_BRACKET_ANY_RIGHT_BRACKET_ANS_CJK, '$1$2$3 $4');
    newText = newText.replace(ANS_CJK_RIGHT_QUOTE_ANY_RIGHT_QUOTE, '$1 $2$3$4');

    newText = newText.replace(AN_LEFT_BRACKET, '$1 $2');
    newText = newText.replace(RIGHT_BRACKET_AN, '$1 $2');

    newText = newText.replace(CJK_ANS, '$1 $2');
    newText = newText.replace(ANS_CJK, '$1 $2');

    newText = newText.replace(S_A, '$1 $2');
    newText = newText.replace(COPYRIGHT_DIGIT, '$1 $2');

    for (const { pattern, open, close } of BRACKET_PATTERNS) {
      newText = newText.replace(pattern, (_match, inner: string) => `${open}${inner.replace(/^ +|(?<! ) +$/g, '')}${close}`);
    }

    // Runs while tags are still hidden, so CJK before a URL inside an attribute value stays as written
    newText = newText.replace(CJK_HTTP_URL, '$1 ');

    newText = newText.replace(CJK_HTML_TAG_MENTION, '$1 ');
    newText = newText.replace(HTML_TAG_MENTION_CJK, ' $1');
    newText = mentionedTagManager.restore(newText);
    newText = htmlTagManager.restore(newText);

    newText = urlManager.restore(newText);
    newText = backtickManager.restore(newText);

    return newText;
  }

  // Spaces the text between the tags of an HTML string, each piece on its own as a page does with its text nodes, and the values of the text attributes. Markup stays as written
  public spaceHtml(html: string) {
    if (typeof html !== 'string') {
      console.warn(`[pangu] spaceHtml(html) only accepts string but got ${typeof html}`);
      return html;
    }

    let spacedHtml = '';
    let textStart = 0;
    let searchStart = 0;
    let foreignDepth = 0; // Inside <svg> or <math>, where a trailing /> does close an element
    let skipped: { name: string; depth: number } | undefined; // The open element whose content stays as written

    const spaceTextBefore = (end: number) => {
      const text = html.slice(textStart, end);
      return skipped ? text : this.spaceHtmlTextRun(text);
    };
    // The rest of an unclosed construct stays as written
    const leaveRest = (start: number) => spacedHtml + spaceTextBefore(start) + html.slice(start);

    for (let start = html.indexOf('<'); start !== -1; start = html.indexOf('<', searchStart)) {
      HTML_TAG_OPEN.lastIndex = start;
      const tagOpen = HTML_TAG_OPEN.exec(html);

      if (!tagOpen) {
        const end = this.findHtmlCommentEnd(html, start);
        if (end === undefined) {
          searchStart = start + 1; // A < that opens nothing is text
          continue;
        }
        if (end === -1) {
          return leaveRest(start);
        }
        spacedHtml += spaceTextBefore(start) + html.slice(start, end);
        textStart = searchStart = end;
        continue;
      }

      const isEndTag = tagOpen[1] === '/';
      const name = tagOpen[2]!.toLowerCase();
      const textValues: { start: number; value: string }[] = [];
      let isOptedOut = false;
      let position = HTML_TAG_OPEN.lastIndex;

      HTML_ATTRIBUTE.lastIndex = position;
      for (let attribute = HTML_ATTRIBUTE.exec(html); attribute; attribute = HTML_ATTRIBUTE.exec(html)) {
        position = HTML_ATTRIBUTE.lastIndex;
        const attributeName = attribute[1]!.toLowerCase();
        const quotedValue = attribute[2] ?? attribute[3];
        const value = quotedValue ?? attribute[4] ?? '';
        // The same opt-outs spacePage() honors
        isOptedOut ||=
          (attributeName === 'contenteditable' && /^(?:true|plaintext-only)?$/i.test(value)) ||
          (attributeName === 'g_editable' && value === 'true') ||
          (attributeName === 'class' && value.split(/[\t\n\f\r ]+/).includes('no-pangu-spacing'));
        // An unquoted value stays as written, since a space would end it
        if (quotedValue !== undefined && HTML_TEXT_ATTRIBUTES.has(attributeName)) {
          textValues.push({ start: position - 1 - quotedValue.length, value: quotedValue });
        }
      }

      HTML_TAG_CLOSE.lastIndex = position;
      const tagClose = HTML_TAG_CLOSE.exec(html);
      if (!tagClose) {
        return leaveRest(start);
      }
      const end = HTML_TAG_CLOSE.lastIndex;

      spacedHtml += spaceTextBefore(start);
      let copied = start;
      if (!isEndTag && !skipped && !isOptedOut) {
        for (const textValue of textValues) {
          spacedHtml += html.slice(copied, textValue.start) + this.spaceHtmlCharacters(textValue.value);
          copied = textValue.start + textValue.value.length;
        }
      }
      spacedHtml += html.slice(copied, end);

      const isForeignRoot = name === 'svg' || name === 'math';
      const isSelfClosed = (foreignDepth > 0 || isForeignRoot) && tagClose[1]!.endsWith('/');
      if (isForeignRoot && !isSelfClosed) {
        foreignDepth = Math.max(0, foreignDepth + (isEndTag ? -1 : 1));
      }

      // The end tags of <rt> and <rp> are optional
      if (skipped && /^r[pt]$/.test(skipped.name) && /^(r[bpt]|rtc|ruby)$/.test(name)) {
        skipped = undefined;
      }
      if (skipped) {
        if (name === skipped.name && !isSelfClosed) {
          skipped.depth += isEndTag ? -1 : 1;
          if (skipped.depth === 0) {
            skipped = undefined;
          }
        }
      } else if (!isEndTag && !isSelfClosed && !VOID_HTML_TAGS.has(name) && (isOptedOut || HTML_SKIPPED_ELEMENTS.test(name))) {
        skipped = { name, depth: 1 };
      }

      textStart = searchStart = end;

      if (!isEndTag && !isSelfClosed && HTML_RAW_TEXT_ELEMENTS.test(name)) {
        const rawTextEnd = this.findHtmlRawTextEnd(html, end, name);
        if (rawTextEnd === -1) {
          return spacedHtml + html.slice(end);
        }
        // A title holds text only, so it is one piece whatever looks like a tag inside it
        spacedHtml += name === 'title' ? spaceTextBefore(rawTextEnd) : html.slice(end, rawTextEnd);
        textStart = searchStart = rawTextEnd;
      }
    }

    return spacedHtml + spaceTextBefore(html.length);
  }

  public hasProperSpacing(text: string) {
    return this.spaceText(text) === text;
  }

  // A comment, doctype, CDATA section or other <! <? </ construct that opens at start: the index past it, -1 when unclosed, or undefined when the < is text
  private findHtmlCommentEnd(html: string, start: number) {
    if (html.startsWith('<!--', start)) {
      HTML_COMMENT_END.lastIndex = start + 2; // <!--> is a whole comment
      return HTML_COMMENT_END.exec(html) ? HTML_COMMENT_END.lastIndex : -1;
    }

    const isCdata = html.startsWith('<![CDATA[', start);
    const next = html[start + 1];
    if (next !== '!' && next !== '?' && !(next === '/' && start + 2 < html.length)) {
      return undefined;
    }

    const closer = isCdata ? ']]>' : '>';
    const found = html.indexOf(closer, start + 2);
    return found === -1 ? -1 : found + closer.length;
  }

  // The index of the end tag that closes a raw text element, or -1
  private findHtmlRawTextEnd(html: string, from: number, name: string) {
    if (name === 'plaintext') {
      return -1;
    }

    const endTag = `</${name}(?=[\\t\\n\\f\\r />])`;
    // In a script, a <script> inside <!-- --> makes the next </script> part of the code
    const token = new RegExp(name === 'script' ? `<!(?=--)|-->|<script(?=[\\t\\n\\f\\r />])|${endTag}` : endTag, 'gi');
    token.lastIndex = from;

    let isInComment = false;
    let isInNestedScript = false;
    for (let match = token.exec(html); match; match = token.exec(html)) {
      if (match[0] === '<!') {
        isInComment = true;
      } else if (match[0] === '-->') {
        isInComment = isInNestedScript = false;
      } else if (match[0][1] !== '/') {
        isInNestedScript = isInComment;
      } else if (isInNestedScript) {
        isInNestedScript = false;
      } else {
        return match.index;
      }
    }
    return -1;
  }

  // Text between tags must stay text: spacing may strip a space inside < >, which would turn a typed "< b >" into a tag
  private spaceHtmlTextRun(text: string) {
    const spacedText = this.spaceHtmlCharacters(text);
    return (spacedText.match(HTML_MARKUP_OPEN)?.length ?? 0) > (text.match(HTML_MARKUP_OPEN)?.length ?? 0) ? text : spacedText;
  }

  // Text spacing on the characters that the references stand for, with every reference written back as it was
  private spaceHtmlCharacters(text: string) {
    if (!text.includes('&')) {
      return this.spaceText(text);
    }

    const characters: { read: string; written: string }[] = [];
    let copied = 0;
    const copyTo = (end: number) => {
      for (const character of text.slice(copied, end)) {
        characters.push({ read: character, written: character });
      }
    };
    for (const match of text.matchAll(HTML_CHARACTER_REFERENCE)) {
      const [written, hex, decimal, name] = match;
      copyTo(match.index);
      copied = match.index + written.length;
      const codePoint = hex ? parseInt(hex, 16) : decimal ? parseInt(decimal, 10) : 0;
      // Control, surrogate and Private Use Area code points (the engine's placeholders) are not read
      const isReadable = (codePoint >= 0x20 && codePoint < 0x80) || (codePoint >= 0xa0 && codePoint < 0xd800) || (codePoint >= 0xf900 && codePoint <= 0x10ffff);
      // U+FFFC stands for a reference that is not read: it is in no character class of any rule
      const read = isReadable ? String.fromCodePoint(codePoint) : (HTML_NAMED_REFERENCES.get(name ?? written.slice(1)) ?? '\ufffc');
      characters.push({ read, written });
    }
    copyTo(text.length);

    const readText = characters.map((character) => character.read).join('');
    const spacedCharacters = Array.from(this.spaceText(readText));

    // Spacing only adds or removes spaces and normalizes middle dots, so the other characters pair up one to one
    let spacedText = '';
    let i = 0;
    let j = 0;
    for (;;) {
      let writtenSpaces = '';
      let spaces = 0;
      while (characters[i]?.read === ' ') {
        writtenSpaces += characters[i++]!.written;
        spaces++;
      }
      let newSpaces = 0;
      while (spacedCharacters[j] === ' ') {
        newSpaces++;
        j++;
      }
      // A space written as a reference stays as written
      spacedText += writtenSpaces.length === spaces ? ' '.repeat(newSpaces) : writtenSpaces;

      const character = characters[i++];
      const spacedCharacter = spacedCharacters[j++];
      if (!character) {
        return spacedCharacter === undefined ? spacedText : text;
      }
      if (character.read === spacedCharacter) {
        spacedText += character.written;
      } else if (spacedCharacter === '\u30fb') {
        spacedText += character.written === character.read ? spacedCharacter : character.written;
      } else {
        return text;
      }
    }
  }

  private trimHttpUrl(url: string) {
    // Count once and slice once: a content script sees attacker text, and rescanning the URL per trimmed character is quadratic on a long run
    let unbalancedClosingParentheses = (url.match(/\)/g) ?? []).length - (url.match(/\(/g) ?? []).length;
    let end = url.length;
    for (; end > 0; end--) {
      const character = url[end - 1]!;
      if (character === ')' && unbalancedClosingParentheses > 0) {
        unbalancedClosingParentheses--;
      } else if (!HTTP_URL_TRAILING_PUNCTUATION.test(character)) {
        break;
      }
    }
    return url.slice(0, end);
  }
}

export const pangu = new Pangu();

export default pangu;
