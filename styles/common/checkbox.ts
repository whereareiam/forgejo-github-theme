import { cssStyle, themeVars } from "@lutinglt/gitea-github-theme/core";

/** GitHub's checkbox (Primer's Checkbox): a 16px box with a 3px radius in the page colour. Native checkboxes and the
 * boxes the issue sidebar pickers draw beside their choices share it. */
export const checkboxStyle = cssStyle({
  boxSizing: "border-box",
  width: "16px",
  height: "16px",
  border: `1px solid ${themeVars.github.borderColor.emphasis}`,
  borderRadius: "3px",
  backgroundColor: themeVars.color.body,
});

/** A checked checkbox: filled with the accent colour, its border too. */
export const checkboxCheckedStyle = cssStyle({
  backgroundColor: themeVars.github.bgColor.accent.emphasis,
  borderColor: themeVars.github.bgColor.accent.emphasis,
});
