export const CONFIG = {
  API_GATEWAY: "http://localhost:8888/api/v1",
  CHATBOT_API: "http://localhost:8000",
};

export const API = {
  LOGIN: "/identity/auth/token",
  REGISTER: "/identity/users/registration",
  GOOGLE_LOGIN: "/identity/auth/outbound/google",
  MY_INFO: "/profile/users/my-profile",
  MY_POST: "/post/my-posts",
  CREATE_POST: "/post/create",
  UPDATE_PROFILE: "/profile/users/my-profile",
  UPDATE_AVATAR: "/profile/users/avatar",
  CHANGE_PASSWORD: "/identity/users/my-password",
  SEARCH_USER: "/profile/users/search",
  MY_CONVERSATIONS: "/chat/conversations/my-conversations",
  CREATE_CONVERSATION: "/chat/conversations/create",
  CREATE_MESSAGE: "/chat/messages/create",
  GET_CONVERSATION_MESSAGES: "/chat/messages",
  DESTINATIONS: "/search/destinations",
  PROVINCES: "/search/provinces",
  GUIDE_RATINGS: "/search/guide-ratings",
  USERS: "/identity/users",
  ROLES: "/identity/roles",
  ROLE_UPGRADE_REQUESTS: "/identity/role-upgrade-requests",
  AUDIT_LOGS: "/identity/audit-logs",
  UPDATE_SCOPE: "/profile/users",
  AI_CONVERSATIONS: "/chat/ai-conversations",
};
export const OAuthConfig = {
  clientId: "663856437946-6osav51957l1pr9l9eqbt1m3e2prvsv9.apps.googleusercontent.com",
  redirectUri: "http://localhost:3000/authenticate",
  authUri: "https://accounts.google.com/o/oauth2/auth",
};