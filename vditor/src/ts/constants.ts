import { CM_THEME_IDS } from "./ui/codeMirrorColorThemes";

declare const VDITOR_VERSION: string;

const _VDITOR_VERSION = VDITOR_VERSION;

export { _VDITOR_VERSION as VDITOR_VERSION };

export abstract class Constants {
  public static readonly ZWSP: string = "\u200b";
  public static readonly DROP_EDITOR: string = "application/editor";
  public static readonly MOBILE_WIDTH: number = 520;
  public static readonly CLASS_MENU_DISABLED: string = "vditor-menu--disabled";
  public static readonly EDIT_TOOLBARS: string[] = ["headings", "bold", "italic", "strike", "underline", "mark", "text-color", "background-color", "text-style", "clear-format", "link", "list",
    "ordered-list", "outdent", "indent", "check", "line", "quote", "code", "inline-code", "insert-after",
    "insert-before", "upload", "table", "callout", "insert"];
  /** CodeMirror color theme ids (see setCodeTheme). */
  public static readonly CODE_THEME: string[] = CM_THEME_IDS;
  public static readonly CODE_LANGUAGES: string[] = ["mermaid", "plantuml", "apache",
    "js", "ts", "html",
    // common
    "properties", "apache", "bash", "c", "csharp", "cpp", "css", "coffeescript", "diff", "go", "xml", "http",
    "json", "java", "javascript", "kotlin", "less", "lua", "makefile", "markdown", "nginx", "objectivec", "php",
    "php-template", "perl", "plaintext", "python", "python-repl", "r", "ruby", "rust", "scss", "sql", "shell",
    "swift", "ini", "typescript", "vbnet", "yaml",
    "ada", "clojure", "dart", "erb", "fortran", "gradle", "haskell", "julia", "julia-repl", "lisp", "matlab",
    "pgsql", "powershell", "sql_more", "stata", "cmake", "mathematica",
    // ext
    "solidity", "yul"
  ];
  public static readonly CDN = `https://unpkg.com/vscode-vditor@${VDITOR_VERSION}`;
  public static readonly MARKDOWN_OPTIONS = {
    autoSpace: false,
    codeBlockPreview: true,
    fixTermTypo: false,
    footnotes: true,
    linkBase: "",
    linkPrefix: "",
    listStyle: false,
    mark: true,
    obsidian: true,
    mathBlockPreview: true,
    paragraphBeginningSpace: false,
    sanitize: true,
    toc: true,
  };
  public static readonly MATH_OPTIONS: IMath = {
    inlineDigit: true,
    macros: {},
  };
}
