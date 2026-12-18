import type { RoutesProps } from "@/presentation/layouts/RouteProps";
import type { AuthenticatedUser } from "@/domain/auth";

export interface ScreenProps {
  params: RoutesProps;
  userLocalStorage: AuthenticatedUser | null;
}
