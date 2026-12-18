import type { ElementType } from "react";

export type RoutesProps = {
  path: string;
  component: ElementType;
  isAuthProtected?: boolean;
  title: string;
  isGlobal?: boolean;
  useHeader?: boolean;
  isAdmin?: boolean;
};
