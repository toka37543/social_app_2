    # Social App - Assignment 2
Posts and comments CRUD, built on the auth and user modules from assignment 1.

## Run
1. `pnpm install`
2. Copy `.env.example` to `.env` and fill it
3. `pnpm start:dev`

For gmail use an app password in `EMAIL_PASSWORD`, and `GOOGLE_CLIENT_ID` is only needed for google sign in.

## Auth
| Method | Endpoint | Body |
| --- | --- | --- |
| POST | /auth/register | username, first_name, last_name, email, password, gender?, age? |
| POST | /auth/resend-otp | email |
| POST | /auth/verify-email | email, otp |
| POST | /auth/login | email, password |
| POST | /auth/google | id_token |
| POST | /auth/refresh-token | refresh_token |
| POST | /auth/forget-password | email |
| POST | /auth/reset-password | email, otp, password |
| POST | /auth/logout | |
| POST | /auth/logout-all | |

- Access token is valid for 15 minutes and refresh token for 7 days.
- Every refresh returns a new refresh token, and using an old one closes the session.
- `AuthGuard` runs on all routes, the ones that don't need a token have `@Public()`.

## User
All of these need `Authorization: Bearer <access_token>`

| Method | Endpoint | Notes |
| --- | --- | --- |
| GET | /user/profile | my profile |
| PATCH | /user/profile | username, first_name, last_name, bio, gender, age |
| PATCH | /user/password | old_password, new_password |
| PATCH | /user/privacy | is_private |
| GET | /user/follow-requests | page, limit |
| PATCH | /user/follow-requests/:id | accept |
| DELETE | /user/follow-requests/:id | reject |
| GET | /users/search | q, page, limit |
| GET | /users/suggestions | |
| GET | /users/:id | |
| GET | /users/:id/followers | page, limit |
| GET | /users/:id/following | page, limit |
| POST | /users/:id/follow | sends a request if the profile is private |
| DELETE | /users/:id/follow | unfollow or cancel the request |

## Posts
| Method | Endpoint | Notes |
| --- | --- | --- |
| POST | /posts | content |
| GET | /posts | my posts, page, limit |
| GET | /posts/:id | |
| PATCH | /posts/:id | post owner only |
| DELETE | /posts/:id | post owner only, deletes its comments too |

Posts of private profiles can be seen only by the followers.

## Comments
| Method | Endpoint | Notes |
| --- | --- | --- |
| POST | /posts/:id/comments | content |
| GET | /posts/:id/comments | page, limit |
| GET | /comments/:id | |
| PATCH | /comments/:id | comment owner only |
| DELETE | /comments/:id | comment owner or post owner |
