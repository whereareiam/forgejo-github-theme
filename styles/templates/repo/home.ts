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

import { css, cssCombine, themeVars } from "@lutinglt/gitea-github-theme/core";

/*
 * The repository overview's rules for markup Forgejo renders too. The overview grid, sidebar and toolbar of the
 * theme's home template are in styles/pages/repository.css, which only the template pack loads.
 */
const repositoryHome = css`
  .page-content.repository.file.list .language-stats {
    background-color: ${themeVars.github.progressBar.track.bgColor};
    display: flex;
    height: 8px;
    margin: 0;
    overflow: hidden;
    padding: 0;
    white-space: nowrap;
    width: 100%;
  }

  @media (max-width: 767.98px) {
    .page-content.repository.file.list .repo-button-row {
      position: relative;
      flex-wrap: nowrap;
      align-items: center;
    }
  }
  @media (max-width: 1079.98px) {
    .page-content.repository.file.list .repo-button-row .repository-summary {
      display: none;
    }
  }
`;

export default cssCombine(repositoryHome);
