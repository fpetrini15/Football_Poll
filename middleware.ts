import { withAuth } from "next-auth/middleware";

export default withAuth({
  pages: { signIn: "/login" },
  callbacks: {
    authorized: ({ token, req }) => {
      const path = req.nextUrl.pathname;
      if (path.startsWith("/admin")) {
        return token?.role === "admin";
      }
      return Boolean(token);
    },
  },
});

export const config = {
  matcher: [
    "/((?!login|setup|invite|api/auth|_next/static|_next/image|favicon.ico|icon.svg|icon.png|apple-icon.svg|apple-icon.png).*)",
  ],
};
