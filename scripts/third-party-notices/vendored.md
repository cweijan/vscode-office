These projects are copied into this repository rather than installed from npm. Each entry gives the files, the original project, the licence and the copyright lines. The full MIT, Apache 2.0, GPL 3.0, LGPL 2.1 and Mulan PSL v2 texts are in Part 3.

### Office Viewer

Zion Docs is a fork of [Office Viewer](https://github.com/cweijan/vscode-office). Licence: MIT, in [LICENSE](LICENSE).

```text
Copyright (c) 2020 Weijan Chen
```

### Vditor

Files: `vditor/`, the Markdown editor, changed by Office Viewer and Zion Docs. Source: [Vanessa219/vditor](https://github.com/Vanessa219/vditor), by way of Office Viewer's fork [vscode-ext-studio/vditor](https://github.com/vscode-ext-studio/vditor). Licence: MIT.

```text
Copyright (c) 2019-present B3log 开源, b3log.org
```

### Lute

Files: `vditor/src/js/lute/lute.min.js`, the Markdown engine, built from Go with GopherJS. Source: [88250/lute](https://github.com/88250/lute). Licence: Mulan PSL v2. Notice from Lute's source files:

```text
Copyright (c) 2019-present, b3log.org
Lute is licensed under Mulan PSL v2.
You can use this software according to the terms and conditions of the Mulan PSL v2.
You may obtain a copy of Mulan PSL v2 at:
        http://license.coscl.org.cn/MulanPSL2
THIS SOFTWARE IS PROVIDED ON AN "AS IS" BASIS, WITHOUT WARRANTIES OF ANY KIND, EITHER EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO NON-INFRINGEMENT, MERCHANTABILITY OR FIT FOR A PARTICULAR PURPOSE.
See the Mulan PSL v2 for more details.
```

The file also contains the GopherJS runtime ([gopherjs/gopherjs](https://github.com/gopherjs/gopherjs)) and parts of the Go 1.17 standard library ([golang/go](https://github.com/golang/go)):

```text
Copyright (c) 2013 Richard Musiol. All rights reserved.

Redistribution and use in source and binary forms, with or without
modification, are permitted provided that the following conditions are
met:

   * Redistributions of source code must retain the above copyright
notice, this list of conditions and the following disclaimer.
   * Redistributions in binary form must reproduce the above
copyright notice, this list of conditions and the following disclaimer
in the documentation and/or other materials provided with the
distribution.

THIS SOFTWARE IS PROVIDED BY THE COPYRIGHT HOLDERS AND CONTRIBUTORS
"AS IS" AND ANY EXPRESS OR IMPLIED WARRANTIES, INCLUDING, BUT NOT
LIMITED TO, THE IMPLIED WARRANTIES OF MERCHANTABILITY AND FITNESS FOR
A PARTICULAR PURPOSE ARE DISCLAIMED. IN NO EVENT SHALL THE COPYRIGHT
OWNER OR CONTRIBUTORS BE LIABLE FOR ANY DIRECT, INDIRECT, INCIDENTAL,
SPECIAL, EXEMPLARY, OR CONSEQUENTIAL DAMAGES (INCLUDING, BUT NOT
LIMITED TO, PROCUREMENT OF SUBSTITUTE GOODS OR SERVICES; LOSS OF USE,
DATA, OR PROFITS; OR BUSINESS INTERRUPTION) HOWEVER CAUSED AND ON ANY
THEORY OF LIABILITY, WHETHER IN CONTRACT, STRICT LIABILITY, OR TORT
(INCLUDING NEGLIGENCE OR OTHERWISE) ARISING IN ANY WAY OUT OF THE USE
OF THIS SOFTWARE, EVEN IF ADVISED OF THE POSSIBILITY OF SUCH DAMAGE.
```

```text
Copyright (c) 2009 The Go Authors. All rights reserved.

Redistribution and use in source and binary forms, with or without
modification, are permitted provided that the following conditions are
met:

   * Redistributions of source code must retain the above copyright
notice, this list of conditions and the following disclaimer.
   * Redistributions in binary form must reproduce the above
copyright notice, this list of conditions and the following disclaimer
in the documentation and/or other materials provided with the
distribution.
   * Neither the name of Google Inc. nor the names of its
contributors may be used to endorse or promote products derived from
this software without specific prior written permission.

THIS SOFTWARE IS PROVIDED BY THE COPYRIGHT HOLDERS AND CONTRIBUTORS
"AS IS" AND ANY EXPRESS OR IMPLIED WARRANTIES, INCLUDING, BUT NOT
LIMITED TO, THE IMPLIED WARRANTIES OF MERCHANTABILITY AND FITNESS FOR
A PARTICULAR PURPOSE ARE DISCLAIMED. IN NO EVENT SHALL THE COPYRIGHT
OWNER OR CONTRIBUTORS BE LIABLE FOR ANY DIRECT, INDIRECT, INCIDENTAL,
SPECIAL, EXEMPLARY, OR CONSEQUENTIAL DAMAGES (INCLUDING, BUT NOT
LIMITED TO, PROCUREMENT OF SUBSTITUTE GOODS OR SERVICES; LOSS OF USE,
DATA, OR PROFITS; OR BUSINESS INTERRUPTION) HOWEVER CAUSED AND ON ANY
THEORY OF LIABILITY, WHETHER IN CONTRACT, STRICT LIABILITY, OR TORT
(INCLUDING NEGLIGENCE OR OTHERWISE) ARISING IN ANY WAY OUT OF THE USE
OF THIS SOFTWARE, EVEN IF ADVISED OF THE POSSIBILITY OF SUCH DAMAGE.
```

### KaTeX

Files: `vditor/src/js/katex/`, KaTeX 0.16.47 with its mhchem extension. Source: [KaTeX/KaTeX](https://github.com/KaTeX/KaTeX). Licence: MIT.

```text
Copyright (c) 2013-2020 Khan Academy and other contributors
```

The mhchem extension is released under the MIT licence as part of KaTeX. It is adapted from the mhchem extension for MathJax, which is licensed under the Apache License 2.0:

```text
Copyright (c) 2011-2015 The MathJax Consortium
Copyright (c) 2015-2018 Martin Hensel
```

### Mermaid

Files: `vditor/src/js/mermaid/mermaid.min.js`, Mermaid 11.15.0. Source: [mermaid-js/mermaid](https://github.com/mermaid-js/mermaid). Licence: MIT.

```text
Copyright (c) 2014 - 2022 Knut Sveidqvist
```

The file bundles Mermaid's own dependencies. The npm package `mermaid` depends on the same projects, so their licences are in Part 2.

### plantuml-encoder

Files: `vditor/src/js/plantuml/plantuml-encoder.min.js`. Source: [markushedvall/plantuml-encoder](https://github.com/markushedvall/plantuml-encoder). Licence: MIT.

```text
Copyright (C) 2015 by Markus Hedvall
```

The file includes pako, whose licence is in Part 2.

### x-spreadsheet

Files: `src/react/view/excel/x-spreadsheet/`, changed by Office Viewer. Source: [myliang/x-spreadsheet](https://github.com/myliang/x-spreadsheet). Licence: MIT.

```text
Copyright (c) 2017 myliang
```

### uDSV

Files: `src/react/view/excel/csvParser.ts`, adapted from uDSV 0.5.3. Source: [leeoniya/uDSV](https://github.com/leeoniya/uDSV). Licence: MIT.

```text
Copyright (c) 2023 Leon Sorokin
```

### REST Client

Files: `src/provider/http/`, `syntaxes/http.tmLanguage.json`, `syntaxes/http-language-configuration.json` and `snippets/http.json`. Source: [Huachao/vscode-restclient](https://github.com/Huachao/vscode-restclient). Licence: MIT.

```text
Copyright (c) 2016 - present Huachao Mao
```

### Paste Image clipboard scripts

Files: `lib/linux.sh`, `lib/mac.applescript` and `lib/pc.ps1`. Source: [mushanshitiancai/vscode-paste-image](https://github.com/mushanshitiancai/vscode-paste-image). Licence: MIT.

```text
Copyright (c) 2016 Mushan Shitiancai
```

`lib/pc.ps1` is adapted from [octan3/img-clipboard-dump](https://github.com/octan3/img-clipboard-dump), which is released under the Unlicense.

### Kotlin grammar

Files: `syntaxes/kotlin.tmLanguage.json` and `syntaxes/kotlin-language-configuration.json`. Source: [fwcd/vscode-kotlin](https://github.com/fwcd/vscode-kotlin). Licence: MIT.

```text
Copyright (c) 2016 George Fraser
Copyright (c) 2018 fwcd
```

### Kusto grammar

Files: `syntaxes/kusto.tmLanguage.json` and `syntaxes/kusto-language-configuration.json`. Source: [rosshamish/kuskus](https://github.com/rosshamish/kuskus), a changed version of [josin/kusto-syntax-highlighting](https://github.com/josin/kusto-syntax-highlighting). Licence: Apache License 2.0.

```text
Copyright 2016 Josef Sin
```

### nginx grammar

Files: `syntaxes/nginx.tmLanguage` and `syntaxes/nginx.configuration.json`. Source: [hangxingliu/vscode-nginx-conf-hint](https://github.com/hangxingliu/vscode-nginx-conf-hint), an earlier version of its grammar with some scope names changed. That project generates the grammar with the scripts in its repository. Licence: GNU General Public License 3.0.

### TOML grammar

Files: `syntaxes/toml.tmLanguage.json` and `syntaxes/toml-language-configuration.json`. Source: [tamasfe/taplo](https://github.com/tamasfe/taplo), an earlier version. The grammar was first maintained by aster. Licence: MIT.

```text
Copyright (c) 2020 Ferenc Tamás
```

### Registry (.reg) grammar

Files: `syntaxes/reg.tmLanguage` and `syntaxes/reg-language-configuration.json`. Source: [mihai-vlc/reg-vscode](https://github.com/mihai-vlc/reg-vscode). Licence: MIT.

```text
Copyright (c) 2020 Mihai Ionut Vilcu
```

### One Dark Modern themes

Files: `theme/onedark-modern.json` and `theme/onedark-modern-classic.json`. Source: [vscode-ext-studio/OneDark-Modern](https://github.com/vscode-ext-studio/OneDark-Modern). Licence: MIT.

```text
Copyright (c) 2022 Weijan Chen
```

### Material Icon Theme

Files: `icons/` and `theme/material-icons.json`. Source: [material-extensions/vscode-material-icon-theme](https://github.com/material-extensions/vscode-material-icon-theme). Licence: MIT.

```text
Copyright (c) 2025 Material Extensions
```

### PDF.js

Files: `resource/pdf/`, PDF.js 3.1.81. Source: [mozilla/pdf.js](https://github.com/mozilla/pdf.js). Licence: Apache License 2.0.

```text
Copyright 2022 Mozilla Foundation
```

The character maps and standard fonts keep their own licences in `resource/pdf/cmaps/LICENSE`, `resource/pdf/standard_fonts/LICENSE_FOXIT` and `resource/pdf/standard_fonts/LICENSE_LIBERATION`.

### Java Bytecode Decompiler (Fernflower)

Files: `resource/java-decompiler.jar`, JetBrains' Java Bytecode Decompiler plugin, build 201.8743.12, which contains the Fernflower decompiler. Source: [JetBrains/intellij-community](https://github.com/JetBrains/intellij-community/tree/master/plugins/java-decompiler). Licence: Apache License 2.0. Notices from that repository:

```text
This software includes code from IntelliJ IDEA
Copyright (C) JetBrains s.r.o.
https://www.jetbrains.com/idea/
```

```text
Copyright © 2014–2025 JetBrains s.r.o.
https://www.jetbrains.com/
```

### 7-Zip and unRAR

Files: `out/7zz.wasm`, copied from the npm package `7z-wasm`, and `out/unrar.wasm`, copied from the npm package `node-unrar-js`. The `7z-wasm` licence files are in Part 2. 7-Zip is licensed under the GNU LGPL 2.1 or later with the unRAR restriction. Its RAR code, and all of `unrar.wasm`, is built from the unRAR source code by Alexander Roshal.

The unRAR code may not be used to develop a RAR (WinRAR) compatible archiver.

Source code: [7-Zip](https://www.7-zip.org/), [use-strict/7z-wasm](https://github.com/use-strict/7z-wasm), [YuJianrong/node-unrar.js](https://github.com/YuJianrong/node-unrar.js) and [unRAR](https://www.rarlab.com/rar_add.htm).

```text
 ******    *****   ******   unRAR - free utility for RAR archives
 **   **  **   **  **   **  ~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~
 ******   *******  ******    License for use and distribution of
 **   **  **   **  **   **   ~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~
 **   **  **   **  **   **         FREE portable version
                                   ~~~~~~~~~~~~~~~~~~~~~

      The source code of unRAR utility is freeware. This means:

   1. All copyrights to RAR and the utility unRAR are exclusively
      owned by the author - Alexander Roshal.

   2. The unRAR sources may be used in any software to handle RAR
      archives without limitations free of charge, but cannot be used
      to re-create the RAR compression algorithm, which is proprietary.
      Distribution of modified unRAR sources in separate form or as a
      part of other software is permitted, provided that it is clearly
      stated in the documentation and source comments that the code may
      not be used to develop a RAR (WinRAR) compatible archiver.

   3. The unRAR utility may be freely distributed. No person or company 
      may charge a fee for the distribution of unRAR without written
      permission from the copyright holder.

   4. THE RAR ARCHIVER AND THE UNRAR UTILITY ARE DISTRIBUTED "AS IS".
      NO WARRANTY OF ANY KIND IS EXPRESSED OR IMPLIED.  YOU USE AT 
      YOUR OWN RISK. THE AUTHOR WILL NOT BE LIABLE FOR DATA LOSS, 
      DAMAGES, LOSS OF PROFITS OR ANY OTHER KIND OF LOSS WHILE USING
      OR MISUSING THIS SOFTWARE.

   5. Installing and using the unRAR utility signifies acceptance of
      these terms and conditions of the license.

   6. If you don't agree with terms of the license you must remove
      unRAR files from your storage devices and cease to use the
      utility.

      Thank you for your interest in RAR and unRAR.


                                            Alexander L. Roshal
```
