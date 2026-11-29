import { postData } from "@/lib/api/postData";

export const logoutUser = () => {
  return postData("auth/logout", {});
};
