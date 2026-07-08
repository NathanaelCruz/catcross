// Ensina o styled-components a conhecer o formato do nosso tema.
// Assim `props.theme.colors.primary` tem autocomplete e checagem de tipo.
import "styled-components";
import type { AppTheme } from "./ui/theme";

declare module "styled-components" {
  // eslint-disable-next-line @typescript-eslint/no-empty-object-type
  export interface DefaultTheme extends AppTheme {}
}
