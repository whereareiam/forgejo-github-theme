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
 * GitHub's hovercard box, the one look of every card that opens over a link: 360px wide, 16px inside, GitHub's border,
 * radius and shadow. Forgejo's card for an issue or pull request comes in a tippy box (its content gets the padding),
 * the theme's own cards (.theme-hovercard, such as the user card) are the box themselves.
 */
const hovercard = css`
  :is(.theme-hovercard, .tippy-box:has(#issue-info-popup)) {
    width: 360px;
    max-width: calc(100vw - 16px) !important;
    border: 1px solid ${themeVars.color.light.border};
    border-radius: 6px;
    background-color: ${themeVars.color.menu};
    box-shadow: ${themeVars.github.shadow.floating.small};
  }
  .theme-hovercard,
  .tippy-box:has(#issue-info-popup) > .tippy-content {
    padding: 16px;
  }
`;

export default cssCombine(hovercard);
