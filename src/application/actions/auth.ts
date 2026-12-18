import type { AuthenticatedUser } from "@/domain/auth";
import type { SuccessResponse } from "./admin/utils";

interface LoginResponse {
  info: Omit<AuthenticatedUser, "token">;
  token: string;
}

import { getScoringClient as getApiInstance } from "@/application/ports/http";
import { toError } from "@/shared/errors";

export type LoginParams = {
  username: string;
  password: string;
};

export const loginAction = async (params: LoginParams) => {
  const api = await getApiInstance();
  try {
    const response = await api.post<LoginResponse>("auth/authWithAccessPin", params);
    return response.data;
  } catch (error) {
    throw toError(error);
  }
};

export type LogoutParams = {
  id: string;
  userLoginID: string;
};

export const logoutAction = async ({ id, userLoginID }: LogoutParams) => {
  const api = await getApiInstance();
  try {
    const response = await api.post<SuccessResponse>("auth/logout", {
      id,
      user_login_id: userLoginID,
    });
    return response.data;
  } catch (error) {
    throw toError(error);
  }
};
