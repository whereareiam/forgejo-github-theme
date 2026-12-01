/*!
 * Copyright (c) https://github.com/lutinglt
 *
 * See the NOTICE file distributed with this work for additional
 * information regarding copyright ownership.
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */

import { css, cssCombine, otherThemeVars } from "@lutinglt/gitea-github-theme/core";

/*
 * The file list's rules for markup Forgejo renders too. The toolbar, Code menu and About modal of the theme's
 * view_content template are in styles/pages/repository.css, which only the template pack loads.
 */
const codeSearch = css`
  /*
 * The preserved Forgejo 15 code-search form is attached to the file list.
 * The newer theme gives standalone file lists a 16px top margin, which must
 * be removed only for this legacy adjacent form.
 */
  .page-content.repository.file.list .code-search + #repo-files-table {
    margin-top: 0;
  }

  .page-content.repository.file.list .code-search [data-test-tag="codesearch"] .ui.action.input > input {
    border-radius: ${otherThemeVars.border.radius} 0 0 ${otherThemeVars.border.radius};
  }

  .page-content.repository.file.list
    .code-search
    [data-test-tag="codesearch"]
    .ui.action.input
    > .ui.dropdown.selection {
    border-radius: 0 !important;
  }

  .page-content.repository.file.list
    .code-search
    [data-test-tag="codesearch"]
    .ui.action.input
    > .ui.button:last-child {
    border-radius: 0 ${otherThemeVars.border.radius} ${otherThemeVars.border.radius} 0 !important;
  }
`;

export default cssCombine(codeSearch);
