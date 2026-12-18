import type { UsersModel, UserLoginModel } from "@musthida/scoring-entities";

export interface AuthenticatedUser extends Pick<UsersModel, "id">, Pick<UserLoginModel, "token"> {
  name?: UsersModel["name"];
  arena?: string;
  event_id?: string;
  role_id?: UsersModel["roles_id"];
  user_login_id?: string;
  eventName?: string;
}
