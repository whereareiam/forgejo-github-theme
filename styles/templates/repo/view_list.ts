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

import { css, cssCombine, otherThemeVars, themeVars } from "@lutinglt/gitea-github-theme/core";

/*
 * The file list's rules for the ids Forgejo renders too. The rows, cells and latest commit of the theme's view_list
 * template are in styles/pages/repository.css, which only the template pack loads.
 */
const repoFileLastCommit = css`
  .repository.file.list #repo-file-commit-box {
    display: block;
  }
`;

const repoFileList = css`
  #repo-files-table {
    width: 100%;
    border: 1px solid ${themeVars.color.secondary.self};
    background: ${themeVars.color.box.body.self};
    border-radius: ${otherThemeVars.border.radius};
    margin: 0 0 16px;
  }

  /* Stock Forgejo renders a table with the same ID. */
  div#repo-files-table {
    display: grid;
    /* 136px holds the age in English; other languages need up to 209px for it, and it never wraps. */
    grid-template-columns: minmax(0, 40%) minmax(0, 1fr) minmax(136px, max-content);
  }

  @media (max-width: 767.98px) {
    div#repo-files-table {
      grid-template-columns: minmax(0, 1fr) max-content;
    }
  }
`;

export default cssCombine(repoFileLastCommit, repoFileList);
