import { version } from "../package.json";

export const renderFooter = (footer: HTMLElement): void => {
  footer.textContent = `Webapp ${version}`;
};
