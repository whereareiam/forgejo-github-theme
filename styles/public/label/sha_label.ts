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

// 提交中的 SHA 标签
const shaLabel = css`
  a.ui.label.sha,
  a.ui.label.commit-id-short {
    border: unset;
    background-color: unset;
    color: ${themeVars.color.text.light.num1};
    font-size: 12px;
    font-weight: 500;
    /* 仪表盘页的提交 SHA 标签居中对齐 */
    margin-top: 2px;
    &:hover {
      background-color: ${themeVars.color.label.hoverBg};
      box-shadow: inset 0 0 0 1px ${themeVars.github.control.transparent.borderColor.active};
    }
  }
  /* Height of the commit SHA label */
  .ui.label.commit-id-short {
    height: 25px;
    font-size: 12px;
  }
`;

export default cssCombine(shaLabel);
