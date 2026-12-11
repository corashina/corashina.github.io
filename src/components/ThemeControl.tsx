import type { JSX } from "react";
import { useMessages } from "../i18n/useLocale";
import { nextTheme, type Theme } from "../theme/theme";
import styles from "../styles/layout.module.scss";

type ThemeControlProps = {
  theme: Theme;
  onToggle: () => void;
};

export function ThemeControl({ theme, onToggle }: ThemeControlProps): JSX.Element {
  const messages = useMessages();
  const labels: Record<Theme, string> = {
    light: messages.theme.toLight,
    dark: messages.theme.toDark,
    blue: messages.theme.toBlue,
  };

  return (
    <button
      aria-label={labels[nextTheme(theme)]}
      className={styles.themeControl}
      onClick={onToggle}
      type="button"
    >
      <span aria-hidden="true" />
    </button>
  );
}
